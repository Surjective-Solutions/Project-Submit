package com.examflow.backend.service.serviceImpl;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Period;
import java.time.ZoneId;
import java.util.List;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.examflow.backend.config.NoConfig;
import com.examflow.backend.dto.StudentEmailResendRequest;
import com.examflow.backend.dto.StudentEmailVerificationResponse;
import com.examflow.backend.dto.StudentEmailVerifyRequest;
import com.examflow.backend.dto.StudentSelfRegistrationRequest;
import com.examflow.backend.dto.StudentSelfRegistrationResponse;
import com.examflow.backend.entity.OtpConfiguration;
import com.examflow.backend.entity.Student;
import com.examflow.backend.enums.StudentStatus;
import com.examflow.backend.repository.OtpConfigurationRepository;
import com.examflow.backend.repository.StudentRepository;
import com.examflow.backend.scheduller.EmailService;
import com.examflow.backend.service.FileStorageService;
import com.examflow.backend.service.StudentRegistrationControllerManager;

// A student registering on their own. The rules are the ones the admin registration uses
// (AdminControllerManagerImpl), so a student can't get in with details an admin would be refused, plus the
// password confirmation and the terms. Nobody is logged in here, so nothing about an existing student is shown
// (no name or student number), and the email code is limited: it lives 3 minutes, a new one can be asked for once
// a minute, and it stops working after 5 wrong guesses.
@Service
public class StudentRegistrationControllerManagerImpl implements StudentRegistrationControllerManager {

    // A signed-up student is active straight away, like one an admin registers.
    private static final Integer ACTIVE_STUDENT_STATUS = StudentStatus.ACTIVE.getSequence();

    // The academy runs on Sri Lanka time, so a student's age is measured there.
    private static final ZoneId ACADEMY_ZONE = ZoneId.of("Asia/Colombo");

    // Same limits as the registration page (student-registration/constants.js).
    private static final int AGE_MIN = 10;
    private static final int AGE_MAX = 30;
    private static final int ADDRESS_MIN = 8;

    private static final List<String> GENDERS = List.of("Female", "Male");
    private static final List<String> GRADES = List.of("10", "11", "12", "13");
    private static final List<String> STREAMS = List.of("Physical Science", "Biological Science", "Commerce",
            "Technology", "Arts");
    private static final List<String> MEDIUMS = List.of("Sinhala", "English", "Tamil");
    private static final List<String> DISTRICTS = List.of("Ampara", "Anuradhapura", "Badulla", "Batticaloa",
            "Colombo", "Galle", "Gampaha", "Hambantota", "Jaffna", "Kalutara", "Kandy", "Kegalle", "Kilinochchi",
            "Kurunegala", "Mannar", "Matale", "Matara", "Monaragala", "Mullaitivu", "Nuwara Eliya", "Polonnaruwa",
            "Puttalam", "Ratnapura", "Trincomalee", "Vavuniya");

    private static final Pattern PHONE = Pattern.compile("^7\\d{8}$");
    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final Pattern POSTAL_CODE = Pattern.compile("^\\d{5}$");
    private static final Pattern NIC = Pattern.compile("^(\\d{9}[VX]|\\d{12})$");
    private static final Pattern SIX_DIGITS = Pattern.compile("^\\d{6}$");

    // Password rules, the same eight as the page (student-registration/password.js).
    private static final List<String> COMMON_PASSWORDS = List.of("password", "12345678", "123456789", "qwerty",
            "abc123", "syzygy", "11111111", "letmein");
    private static final int PASSWORD_MIN_LENGTH = 8;
    private static final int MIN_NAME_LETTERS = 3;
    private static final int PHONE_TAIL_DIGITS = 6;

    private static final String STUDENT_NUMBER_CONFIG = "student";

    // The email code. Status 2 = live, 1 = used or switched off (the same values the instructor codes use).
    private static final int CODE_ACTIVE = 2;
    private static final int CODE_INACTIVE = 1;
    private static final int CODE_NOT_SENT = 1;
    private static final long CODE_LIFETIME_MS = 3L * 60 * 1000;
    private static final int RESEND_WAIT_SECONDS = 60;
    private static final int MAX_WRONG_CODES = 5;

    private final StudentRepository studentRepository;
    private final OtpConfigurationRepository otpConfigurationRepository;
    private final FileStorageService fileStorageService;
    private final BCryptPasswordEncoder passwordEncoder;
    private final NoConfig noConfig;
    private final EmailService emailService;
    private final SecureRandom random = new SecureRandom();

    @Autowired
    public StudentRegistrationControllerManagerImpl(StudentRepository studentRepository,
            OtpConfigurationRepository otpConfigurationRepository,
            FileStorageService fileStorageService,
            BCryptPasswordEncoder passwordEncoder,
            NoConfig noConfig,
            EmailService emailService) {
        this.studentRepository = studentRepository;
        this.otpConfigurationRepository = otpConfigurationRepository;
        this.fileStorageService = fileStorageService;
        this.passwordEncoder = passwordEncoder;
        this.noConfig = noConfig;
        this.emailService = emailService;
    }

    // Register ------------------------------------------------------------

    @Override
    @Transactional
    public StudentSelfRegistrationResponse register(StudentSelfRegistrationRequest registration,
            MultipartFile photo) {

        StudentSelfRegistrationResponse response = new StudentSelfRegistrationResponse();
        response.setCodeSent(false);

        if (registration == null) {
            return failed(response, null, "Fill in the registration form.");
        }

        Problem problem = validate(registration, photo);
        if (problem != null) {
            return failed(response, problem.field, problem.message);
        }

        String contact = toLocalNumber(normalizePhone(registration.getContactNumber()));
        if (contactTaken(contact)) {
            return failed(response, "contactNumber",
                    "This contact number is already registered. Try signing in instead.");
        }

        String email = trim(registration.getEmail());
        if (emailTaken(email)) {
            return failed(response, "email", "An account with this email already exists. Try signing in instead.");
        }

        // Taken last among the checks: the counter only moves when the student will be saved,
        // and @Transactional rolls it back if anything below fails.
        String studentNo = noConfig.NoConfigCreation(STUDENT_NUMBER_CONFIG);
        if (isBlank(studentNo)) {
            return failed(response, null, "Registration is not available right now. Please contact the institute.");
        }

        boolean advancedLevel = isAdvancedLevel(registration.getGrade());
        String hashedPassword = passwordEncoder.encode(registration.getPassword());

        Student student = new Student();
        student.setFirstName(trim(registration.getFirstName()));
        student.setLastName(trim(registration.getLastName()));
        student.setContactNumber(contact);
        student.setDob(LocalDate.parse(trim(registration.getDateOfBirth())));
        student.setGender(registration.getGender());
        student.setAddress(trim(registration.getAddress()));
        student.setCity(trim(registration.getCity()));
        student.setPostalCode(isBlank(registration.getPostalCode()) ? null : trim(registration.getPostalCode()));
        student.setDistrict(registration.getDistrict());
        student.setGuardianName(trim(registration.getGuardianName()));
        student.setGuardianContactNumber(toLocalNumber(normalizePhone(registration.getGuardianContact())));
        student.setEmail(email);
        student.setNic(isBlank(registration.getNic()) ? null : normalizeNic(registration.getNic()));
        student.setWhatsappNumber(isBlank(registration.getWhatsappNumber()) ? contact
                : toLocalNumber(normalizePhone(registration.getWhatsappNumber())));
        student.setSchoolName(trim(registration.getSchool()));
        student.setGrade(registration.getGrade());
        student.setSubjectStream(advancedLevel ? registration.getStream() : null);
        student.setMedium(registration.getMedium());
        student.setExamYear(registration.getExamYear());
        student.setMarketingConsent(Boolean.TRUE.equals(registration.getMarketingConsent()));
        student.setTermsAccepted(Boolean.TRUE.equals(registration.getTermsAccepted()));

        // Login checks finalPassword; password and confirmPassword are kept in step the way the admin
        // registration does it. The plain text is never stored.
        student.setPassword(hashedPassword);
        student.setConfirmPassword(hashedPassword);
        student.setFinalPassword(hashedPassword);

        student.setStudentNo(studentNo);
        student.setStatus(ACTIVE_STUDENT_STATUS);
        student.setIsFirstLogin(true);
        student.setEmailVerified(false);
        student.setRegisterDateTime(LocalDateTime.now());

        if (photo != null && !photo.isEmpty()) {
            student.setProfilePhoto(fileStorageService.saveProfilePhoto(photo));
        }

        studentRepository.save(student);

        // The account exists whether or not the email goes out; the student can ask for another code.
        boolean sent = sendNewCode(student);

        response.setIsSuccess(true);
        response.setStudentId(student.getStudentNo());
        response.setCodeSent(sent);
        response.setResendInSeconds(RESEND_WAIT_SECONDS);
        response.setMessage(sent
                ? "Account created. We sent a 6-digit code to your email."
                : "Account created, but we could not send the code to your email. Use Resend code.");
        return response;
    }

    // Verify the email ------------------------------------------------------

    @Override
    @Transactional
    public StudentEmailVerificationResponse verifyEmail(StudentEmailVerifyRequest verification) {

        StudentEmailVerificationResponse response = new StudentEmailVerificationResponse();

        String email = verification == null ? null : trim(verification.getEmail());
        String code = verification == null ? null : trim(verification.getCode());
        if (isBlank(email) || code == null || !SIX_DIGITS.matcher(code).matches()) {
            return verificationFailed(response, "Enter the 6-digit code from your email.");
        }

        OtpConfiguration otp = otpConfigurationRepository
                .findFirstByEmailIgnoreCaseAndStatusAndStudentIsNotNullOrderByOtpConfigSeqDesc(email, CODE_ACTIVE);
        if (otp == null || otp.getStudent() == null || otp.getOtp() == null) {
            return verificationFailed(response, "This code is no longer valid. Ask for a new one.");
        }
        if (otp.getOtpExpiryTime() == null || otp.getOtpExpiryTime() < System.currentTimeMillis()) {
            return verificationFailed(response, "This code has expired. Ask for a new one.");
        }

        if (otp.getOtp().intValue() != Integer.parseInt(code)) {
            int wrong = (otp.getFailedAttempts() == null ? 0 : otp.getFailedAttempts()) + 1;
            otp.setFailedAttempts(wrong);
            if (wrong >= MAX_WRONG_CODES) {
                otp.setStatus(CODE_INACTIVE);
                otpConfigurationRepository.save(otp);
                return verificationFailed(response, "Too many wrong codes. Ask for a new one.");
            }
            otpConfigurationRepository.save(otp);
            int left = MAX_WRONG_CODES - wrong;
            return verificationFailed(response,
                    "That code is not right. " + left + (left == 1 ? " try" : " tries") + " left.");
        }

        otp.setStatus(CODE_INACTIVE);
        otpConfigurationRepository.save(otp);

        Student student = otp.getStudent();
        student.setEmailVerified(true);
        studentRepository.save(student);

        response.setIsSuccess(true);
        response.setMessage("Your email is verified.");
        return response;
    }

    // Resend --------------------------------------------------------------

    @Override
    @Transactional
    public StudentEmailVerificationResponse resendCode(StudentEmailResendRequest resend) {

        StudentEmailVerificationResponse response = new StudentEmailVerificationResponse();

        String email = resend == null ? null : trim(resend.getEmail());
        if (isBlank(email) || !EMAIL.matcher(email).matches()) {
            return verificationFailed(response, "Enter a valid email address.");
        }

        // The same answer whether or not the email belongs to a student waiting to verify,
        // so this can't be used to find out who is registered.
        Student student = findStudentByEmail(email);
        if (student == null || Boolean.TRUE.equals(student.getEmailVerified())) {
            return neutralResend(response);
        }

        OtpConfiguration last = otpConfigurationRepository.findFirstByStudentOrderByOtpConfigSeqDesc(student);
        if (last != null && last.getGeneratedTime() != null) {
            long since = Duration.between(last.getGeneratedTime(), LocalDateTime.now()).getSeconds();
            long wait = RESEND_WAIT_SECONDS - since;
            if (wait > 0) {
                response.setIsSuccess(false);
                response.setResendInSeconds((int) wait);
                response.setMessage("Please wait " + wait + (wait == 1 ? " second" : " seconds")
                        + " before asking for another code.");
                return response;
            }
        }

        if (!sendNewCode(student)) {
            response.setIsSuccess(false);
            response.setResendInSeconds(0);
            response.setMessage("We could not send the email right now. Please try again in a moment.");
            return response;
        }
        return neutralResend(response);
    }

    private StudentEmailVerificationResponse neutralResend(StudentEmailVerificationResponse response) {
        response.setIsSuccess(true);
        response.setResendInSeconds(RESEND_WAIT_SECONDS);
        response.setMessage("If this email is waiting to be verified, a new code is on its way. It is valid for 3 minutes.");
        return response;
    }

    // The email code ----------------------------------------------------------

    // Switches off the student's earlier live codes, stores a new one, and emails it. True when the email went out.
    // The code is saved before it is sent, so a code that reaches the student always has a row behind it.
    // The student link is set and the contact number is left empty, so these rows never meet the instructor ones,
    // which are looked up by contact number.
    private boolean sendNewCode(Student student) {
        for (OtpConfiguration old : otpConfigurationRepository.findByStudentAndStatus(student, CODE_ACTIVE)) {
            old.setStatus(CODE_INACTIVE);
            otpConfigurationRepository.save(old);
        }

        int code = 100000 + random.nextInt(900000);
        OtpConfiguration otp = new OtpConfiguration();
        otp.setStudent(student);
        otp.setEmail(student.getEmail());
        otp.setOtp(code);
        otp.setGeneratedTime(LocalDateTime.now());
        otp.setOtpExpiryTime(System.currentTimeMillis() + CODE_LIFETIME_MS);
        otp.setStatus(CODE_ACTIVE);
        otp.setSendStatus(CODE_NOT_SENT);
        otp.setFailedAttempts(0);
        otpConfigurationRepository.save(otp);

        // Never logged. A missing email template or a mail server that is down must not undo the sign-up.
        try {
            emailService.sendOTP(student.getEmail(), code);
            return true;
        } catch (Exception e) {
            System.out.println("Could not send the verification email: " + e.getMessage());
            return false;
        }
    }

    // Validation ---------------------------------------------------------

    private static final class Problem {
        final String field;
        final String message;

        Problem(String field, String message) {
            this.field = field;
            this.message = message;
        }
    }

    // Repeats every rule the registration page checks, because the page can be bypassed.
    // Returns what to show and which field it is about, or null when the student can be saved.
    private Problem validate(StudentSelfRegistrationRequest r, MultipartFile photo) {

        if (isBlank(r.getFirstName())) {
            return new Problem("firstName", "Enter your first name.");
        }
        if (isBlank(r.getLastName())) {
            return new Problem("lastName", "Enter your last name.");
        }
        if (!PHONE.matcher(normalizePhone(r.getContactNumber())).matches()) {
            return new Problem("contactNumber", "Enter a valid contact number, e.g. 077 123 4567.");
        }

        LocalDate dob = parseDate(r.getDateOfBirth());
        if (dob == null) {
            return new Problem("dateOfBirth", "Enter your date of birth.");
        }
        int age = Period.between(dob, LocalDate.now(ACADEMY_ZONE)).getYears();
        if (dob.isAfter(LocalDate.now(ACADEMY_ZONE)) || age < AGE_MIN || age > AGE_MAX) {
            return new Problem("dateOfBirth",
                    "Check the date of birth. You should be " + AGE_MIN + " to " + AGE_MAX + " years old.");
        }

        if (!isOneOf(GENDERS, r.getGender())) {
            return new Problem("gender", "Select your gender.");
        }
        if (isBlank(r.getAddress()) || trim(r.getAddress()).length() < ADDRESS_MIN) {
            return new Problem("address", "Enter your full address (at least " + ADDRESS_MIN + " characters).");
        }
        if (isBlank(r.getCity())) {
            return new Problem("city", "Enter your city.");
        }
        if (!isBlank(r.getPostalCode()) && !POSTAL_CODE.matcher(trim(r.getPostalCode())).matches()) {
            return new Problem("postalCode", "Enter a 5-digit postal code, e.g. 20400.");
        }
        if (!isOneOf(DISTRICTS, r.getDistrict())) {
            return new Problem("district", "Select your district.");
        }

        if (isBlank(r.getGuardianName())) {
            return new Problem("guardianName", "Enter your guardian's name.");
        }
        if (!PHONE.matcher(normalizePhone(r.getGuardianContact())).matches()) {
            return new Problem("guardianContact", "Enter a valid guardian contact number, e.g. 077 123 4567.");
        }

        if (isBlank(r.getEmail()) || !EMAIL.matcher(trim(r.getEmail())).matches()) {
            return new Problem("email", "Enter a valid email address, e.g. student@gmail.com.");
        }
        if (isBlank(r.getSchool())) {
            return new Problem("school", "Enter your school name.");
        }
        if (!isBlank(r.getNic()) && !NIC.matcher(normalizeNic(r.getNic())).matches()) {
            return new Problem("nic", "Enter a valid NIC, e.g. 200912345678 or 912345678V.");
        }
        // A blank WhatsApp number means "same as the contact number"; a given one must be valid.
        if (!isBlank(r.getWhatsappNumber()) && !PHONE.matcher(normalizePhone(r.getWhatsappNumber())).matches()) {
            return new Problem("whatsappNumber", "Enter a valid WhatsApp number, e.g. 077 123 4567.");
        }

        if (!isOneOf(GRADES, r.getGrade())) {
            return new Problem("grade", "Select your grade.");
        }
        if (isAdvancedLevel(r.getGrade()) && !isOneOf(STREAMS, r.getStream())) {
            return new Problem("stream", "Select your subject stream.");
        }
        if (!isOneOf(MEDIUMS, r.getMedium())) {
            return new Problem("medium", "Select your medium.");
        }
        int thisYear = LocalDate.now(ACADEMY_ZONE).getYear();
        if (r.getExamYear() == null || r.getExamYear() < thisYear - 1 || r.getExamYear() > thisYear + 5) {
            return new Problem("examYear", "Select your exam year.");
        }

        String photoProblem = fileStorageService.validateProfilePhoto(photo);
        if (photoProblem != null) {
            return new Problem("photo", photoProblem);
        }

        if (!passwordMeetsRules(r)) {
            return new Problem("password", "The password does not meet the requirements.");
        }
        if (!r.getPassword().equals(r.getConfirmPassword())) {
            return new Problem("confirmPassword", "The two passwords don't match.");
        }
        if (!Boolean.TRUE.equals(r.getTermsAccepted())) {
            return new Problem("termsAccepted", "You must accept the Terms of Service and Privacy Policy.");
        }
        return null;
    }

    private boolean passwordMeetsRules(StudentSelfRegistrationRequest r) {
        String password = r.getPassword() != null ? r.getPassword() : "";
        String lower = password.toLowerCase();

        boolean valid = password.length() >= PASSWORD_MIN_LENGTH
                && password.chars().anyMatch(Character::isUpperCase)
                && password.chars().anyMatch(Character::isLowerCase)
                && password.chars().anyMatch(Character::isDigit)
                && password.codePoints().anyMatch(cp -> !Character.isLetterOrDigit(cp) && !Character.isWhitespace(cp))
                && password.chars().noneMatch(Character::isWhitespace)
                && COMMON_PASSWORDS.stream().noneMatch(lower::contains);

        return valid && !containsPersonalInfo(password, r);
    }

    // True when the password holds the first or last name (3+ letters, any case) or the last
    // six digits of the contact number.
    private boolean containsPersonalInfo(String password, StudentSelfRegistrationRequest r) {
        String lower = password.toLowerCase();
        for (String name : new String[] { r.getFirstName(), r.getLastName() }) {
            String compact = name != null ? name.replaceAll("\\s+", "").toLowerCase() : "";
            long letters = compact.codePoints().filter(Character::isLetter).count();
            if (letters >= MIN_NAME_LETTERS && lower.contains(compact)) {
                return true;
            }
        }
        String digits = normalizePhone(r.getContactNumber());
        return digits.length() >= PHONE_TAIL_DIGITS
                && password.contains(digits.substring(digits.length() - PHONE_TAIL_DIGITS));
    }

    // Small helpers ------------------------------------------------------

    // Students from the old sign-up form were saved as "+94771234567" and the admin form saves "0771234567",
    // so a number counts as taken in either form.
    private boolean contactTaken(String localNumber) {
        String international = "+94" + localNumber.substring(1);
        return !studentRepository.findByContactNumber(localNumber).isEmpty()
                || !studentRepository.findByContactNumber(international).isEmpty();
    }

    private boolean emailTaken(String email) {
        return findStudentByEmail(email) != null;
    }

    // Looks for the email as typed, then in lower case (login compares emails exactly).
    private Student findStudentByEmail(String email) {
        List<Student> found = studentRepository.findByEmail(email);
        if (found.isEmpty() && !email.equals(email.toLowerCase())) {
            found = studentRepository.findByEmail(email.toLowerCase());
        }
        return found.isEmpty() ? null : found.get(0);
    }

    private StudentSelfRegistrationResponse failed(StudentSelfRegistrationResponse response, String field,
            String message) {
        response.setIsSuccess(false);
        response.setField(field);
        response.setMessage(message);
        return response;
    }

    private StudentEmailVerificationResponse verificationFailed(StudentEmailVerificationResponse response,
            String message) {
        response.setIsSuccess(false);
        response.setMessage(message);
        return response;
    }

    // List.of(...).contains(null) throws, so a missing value has to be handled before asking the list.
    private boolean isOneOf(List<String> options, String value) {
        return value != null && options.contains(value);
    }

    private boolean isAdvancedLevel(String grade) {
        return "12".equals(grade) || "13".equals(grade);
    }

    // Digits only, without a leading 94 or 0: a valid mobile number is then 7 + 8 digits.
    private String normalizePhone(String value) {
        String digits = value != null ? value.replaceAll("\\D", "") : "";
        if (digits.startsWith("94")) {
            digits = digits.substring(2);
        }
        if (digits.startsWith("0")) {
            digits = digits.substring(1);
        }
        return digits;
    }

    // The format students are stored and log in with: "0771234567".
    private String toLocalNumber(String normalizedPhone) {
        return "0" + normalizedPhone;
    }

    private String normalizeNic(String nic) {
        return nic != null ? nic.replaceAll("\\s", "").toUpperCase() : null;
    }

    private LocalDate parseDate(String value) {
        if (isBlank(value)) {
            return null;
        }
        try {
            return LocalDate.parse(value.trim());
        } catch (Exception e) {
            return null;
        }
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private String trim(String value) {
        return value != null ? value.trim() : null;
    }

}
