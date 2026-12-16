package com.examflow.backend.service.serviceImpl;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.examflow.backend.dto.StudentRecordingAccessResponse;
import com.examflow.backend.dto.StudentStudyPackActionResponse;
import com.examflow.backend.dto.StudentStudyPackResponse;
import com.examflow.backend.entity.ClassRecording;
import com.examflow.backend.entity.Student;
import com.examflow.backend.entity.StudyPack;
import com.examflow.backend.entity.StudyPackItem;
import com.examflow.backend.entity.StudyPackPurchase;
import com.examflow.backend.entity.Tutor;
import com.examflow.backend.enums.StudyPackStatus;
import com.examflow.backend.repository.ClassRecordingRepository;
import com.examflow.backend.repository.StudentRepository;
import com.examflow.backend.repository.StudyPackItemRepository;
import com.examflow.backend.repository.StudyPackPurchaseRepository;
import com.examflow.backend.repository.StudyPackRepository;
import com.examflow.backend.service.FileStorageService;
import com.examflow.backend.service.StudentStudyPackManager;
import com.examflow.backend.service.StudyPackAccessRules;

import jakarta.servlet.http.HttpServletRequest;

@Service
public class StudentStudyPackManagerImpl implements StudentStudyPackManager {

    private static final String COVER_ADDRESS = "/uploads/study_pack_covers/";

    private static final int MAX_REFERENCE_LENGTH = 60;

    private static final EnumSet<StudyPackStatus> ON_SALE = EnumSet.of(StudyPackStatus.PUBLISHED);

    private final HttpServletRequest request;
    private final StudentRepository studentRepository;
    private final StudyPackRepository studyPackRepository;
    private final StudyPackItemRepository studyPackItemRepository;
    private final StudyPackPurchaseRepository studyPackPurchaseRepository;
    private final ClassRecordingRepository classRecordingRepository;
    private final FileStorageService fileStorageService;

    // Off by default. Turn it on (studypack.online-payment.test-mode=true) to try the card payment flow before a real
    // payment gateway exists: a student's "pay online" then records a paid purchase without taking any money.
    private final boolean onlinePaymentTestMode;

    @Autowired
    public StudentStudyPackManagerImpl(HttpServletRequest request,
            StudentRepository studentRepository,
            StudyPackRepository studyPackRepository,
            StudyPackItemRepository studyPackItemRepository,
            StudyPackPurchaseRepository studyPackPurchaseRepository,
            ClassRecordingRepository classRecordingRepository,
            FileStorageService fileStorageService,
            @Value("${studypack.online-payment.test-mode:false}") boolean onlinePaymentTestMode) {
        this.request = request;
        this.studentRepository = studentRepository;
        this.studyPackRepository = studyPackRepository;
        this.studyPackItemRepository = studyPackItemRepository;
        this.studyPackPurchaseRepository = studyPackPurchaseRepository;
        this.classRecordingRepository = classRecordingRepository;
        this.fileStorageService = fileStorageService;
        this.onlinePaymentTestMode = onlinePaymentTestMode;
    }

    // List ----------------------------------------------------------------

    @Override
    @Transactional(readOnly = true)
    public List<StudentStudyPackResponse> getStudyPacks() {
        Student student = currentStudent();
        LocalDateTime now = LocalDateTime.now();

        List<StudyPackPurchase> purchases = studyPackPurchaseRepository.findByStudent(student);
        Map<Integer, List<StudyPackPurchase>> purchasesByPack = new HashMap<>();
        for (StudyPackPurchase purchase : purchases) {
            purchasesByPack.computeIfAbsent(purchase.getStudyPack().getStudyPackSeq(), key -> new ArrayList<>())
                    .add(purchase);
        }

        // The packs on sale, then the packs the student paid for that are no longer on sale (they keep working). A draft
        // is never shown.
        Map<Integer, StudyPack> packs = new LinkedHashMap<>();
        for (StudyPack pack : studyPackRepository.findByStatusInOrderByLastModifiedDateTimeDesc(ON_SALE)) {
            packs.put(pack.getStudyPackSeq(), pack);
        }
        for (StudyPackPurchase purchase : purchases) {
            StudyPack pack = purchase.getStudyPack();
            if (StudyPackPurchase.STATUS_PAID.equals(purchase.getStatus()) && pack.getStatus() != StudyPackStatus.DRAFT) {
                packs.putIfAbsent(pack.getStudyPackSeq(), pack);
            }
        }

        List<StudentStudyPackResponse> responses = new ArrayList<>();
        if (packs.isEmpty()) {
            return responses;
        }

        // One query for the sessions of all the packs, then handed out by pack.
        Map<Integer, List<StudyPackItem>> itemsByPack = new HashMap<>();
        for (StudyPackItem item : studyPackItemRepository.findByStudyPackInAndStatusOrderByDisplayOrderAsc(packs.values(),
                StudyPackItem.STATUS_ACTIVE)) {
            itemsByPack.computeIfAbsent(item.getStudyPack().getStudyPackSeq(), key -> new ArrayList<>()).add(item);
        }
        for (StudyPack pack : packs.values()) {
            responses.add(toResponse(pack, itemsByPack.getOrDefault(pack.getStudyPackSeq(), new ArrayList<>()),
                    purchasesByPack.getOrDefault(pack.getStudyPackSeq(), new ArrayList<>()), now));
        }
        return responses;
    }

    // Pay online -----------------------------------------------------------

    @Override
    @Transactional
    public StudentStudyPackActionResponse payOnline(Integer packId) {
        Student student = currentStudent();
        StudyPack pack = packOnSale(packId);
        if (pack == null) {
            return failed("This study pack is no longer available.");
        }
        String blocked = cannotBuy(student, pack);
        if (blocked != null) {
            return failed(blocked);
        }

        // No payment gateway is connected yet. Without the test setting nothing is bought, so a student can never get a
        // pack for free by calling this.
        if (!onlinePaymentTestMode) {
            return failed("Online payment is not available yet. Please pay by bank transfer.");
        }

        LocalDateTime now = LocalDateTime.now();
        StudyPackPurchase purchase = newPurchase(student, pack, StudyPackPurchase.METHOD_ONLINE, now);
        purchase.setStatus(StudyPackPurchase.STATUS_PAID);
        purchase.setPurchasedDateTime(now);
        purchase.setExpiresDateTime(StudyPackAccessRules.expiryFor(pack, now));
        studyPackPurchaseRepository.save(purchase);

        pack.setSoldCount((pack.getSoldCount() == null ? 0 : pack.getSoldCount()) + 1);
        studyPackRepository.save(pack);

        return succeeded("Payment received. The study pack is yours.", pack, student, now);
    }

    // Bank transfer ----------------------------------------------------------

    @Override
    @Transactional
    public StudentStudyPackActionResponse submitBankTransfer(Integer packId, MultipartFile slip, String reference) {
        Student student = currentStudent();
        StudyPack pack = packOnSale(packId);
        if (pack == null) {
            return failed("This study pack is no longer available.");
        }
        String blocked = cannotBuy(student, pack);
        if (blocked != null) {
            return failed(blocked);
        }

        String slipProblem = fileStorageService.validateStudyPackSlip(slip);
        if (slipProblem != null) {
            return failed(slipProblem);
        }

        String ref = reference == null ? "" : reference.trim();
        if (ref.length() > MAX_REFERENCE_LENGTH) {
            return failed("The payment reference is too long.");
        }
        if (ref.isEmpty()) {
            ref = "SP-" + pack.getStudyPackSeq();
        }

        LocalDateTime now = LocalDateTime.now();
        StudyPackPurchase purchase = newPurchase(student, pack, StudyPackPurchase.METHOD_BANK, now);
        purchase.setStatus(StudyPackPurchase.STATUS_PENDING);
        purchase.setPaymentReference(ref);
        purchase.setSlipFile(fileStorageService.saveStudyPackSlip(slip));
        studyPackPurchaseRepository.save(purchase);

        return succeeded("Your payment slip was sent. The pack opens once it is approved.", pack, student, now);
    }

    // Recording ------------------------------------------------------------

    @Override
    @Transactional(readOnly = true)
    public StudentRecordingAccessResponse getRecording(Integer packId, String recordingCode) {
        Student student = currentStudent();
        LocalDateTime now = LocalDateTime.now();

        StudyPack pack = packId == null ? null : studyPackRepository.findById(packId).orElse(null);
        if (pack == null || pack.getStatus() == StudyPackStatus.DRAFT || !hasAccess(student, pack, now)) {
            // The same answer for a pack that does not exist and one the student has not bought.
            return recordingFailed("You don't have access to this study pack.");
        }

        String code = recordingCode == null ? "" : recordingCode.replaceAll("\\s+", "").toUpperCase();
        StudyPackItem found = null;
        for (StudyPackItem item : studyPackItemRepository.findByStudyPackAndStatusOrderByDisplayOrderAsc(pack,
                StudyPackItem.STATUS_ACTIVE)) {
            if (code.equalsIgnoreCase(item.getRecordingCode())) {
                found = item;
                break;
            }
        }
        if (found == null) {
            return recordingFailed("This session is not part of the study pack.");
        }

        ClassRecording recording = found.getClassRecording();
        if (recording == null) {
            recording = classRecordingRepository.findByRecordingCodeIgnoreCaseAndStatus(code,
                    ClassRecording.STATUS_ACTIVE);
        }
        if (recording == null || !ClassRecording.STATUS_ACTIVE.equals(recording.getStatus())) {
            return recordingFailed("This recording is no longer available.");
        }
        if (recording.getVideoUrl() == null || recording.getVideoUrl().isBlank()) {
            return recordingFailed("The video for this session is not ready yet.");
        }

        StudentRecordingAccessResponse response = new StudentRecordingAccessResponse();
        response.setIsSuccess(true);
        response.setMessage("OK");
        response.setCode(found.getRecordingCode());
        response.setTitle(found.getLessonTitle());
        response.setVideoUrl(recording.getVideoUrl());
        return response;
    }

    // Rules ----------------------------------------------------------------

    // A pack on sale, or null.
    private StudyPack packOnSale(Integer packId) {
        StudyPack pack = packId == null ? null : studyPackRepository.findById(packId).orElse(null);
        return pack != null && pack.getStatus() == StudyPackStatus.PUBLISHED ? pack : null;
    }

    // Why this student can't buy the pack right now, or null when they can. The same pack can be bought again only after
    // the earlier access ran out.
    private String cannotBuy(Student student, StudyPack pack) {
        LocalDateTime now = LocalDateTime.now();
        for (StudyPackPurchase purchase : studyPackPurchaseRepository.findByStudentAndStudyPack(student, pack)) {
            if (StudyPackPurchase.STATUS_PENDING.equals(purchase.getStatus())) {
                return "You already sent a payment for this pack. It is waiting for approval.";
            }
            if (StudyPackAccessRules.isActive(purchase, now)) {
                return "You already own this study pack.";
            }
        }
        return null;
    }

    private boolean hasAccess(Student student, StudyPack pack, LocalDateTime now) {
        for (StudyPackPurchase purchase : studyPackPurchaseRepository.findByStudentAndStudyPack(student, pack)) {
            if (StudyPackAccessRules.isActive(purchase, now)) {
                return true;
            }
        }
        return false;
    }

    private StudyPackPurchase newPurchase(Student student, StudyPack pack, String method, LocalDateTime now) {
        String username = "student:" + student.getStudentSeq();
        StudyPackPurchase purchase = new StudyPackPurchase();
        purchase.setStudent(student);
        purchase.setStudyPack(pack);
        purchase.setPricePaid(pack.getStudyPackPrice() == null ? 0.0 : pack.getStudyPackPrice());
        purchase.setPaymentMethod(method);
        purchase.setCreatedBy(username);
        purchase.setCreatedDateTime(now);
        purchase.setLastModifiedBy(username);
        purchase.setLastModifiedDateTime(now);
        return purchase;
    }

    // Response -----------------------------------------------------------

    // The pack as it stands for this student, read fresh after a purchase.
    private StudentStudyPackActionResponse succeeded(String message, StudyPack pack, Student student, LocalDateTime now) {
        List<StudyPackItem> items = studyPackItemRepository.findByStudyPackAndStatusOrderByDisplayOrderAsc(pack,
                StudyPackItem.STATUS_ACTIVE);
        List<StudyPackPurchase> purchases = studyPackPurchaseRepository.findByStudentAndStudyPack(student, pack);
        StudentStudyPackActionResponse response = new StudentStudyPackActionResponse();
        response.setIsSuccess(true);
        response.setMessage(message);
        response.setPack(toResponse(pack, items, purchases, now));
        return response;
    }

    private StudentStudyPackActionResponse failed(String message) {
        StudentStudyPackActionResponse response = new StudentStudyPackActionResponse();
        response.setIsSuccess(false);
        response.setMessage(message);
        return response;
    }

    private StudentRecordingAccessResponse recordingFailed(String message) {
        StudentRecordingAccessResponse response = new StudentRecordingAccessResponse();
        response.setIsSuccess(false);
        response.setMessage(message);
        return response;
    }

    // `purchases` are this student's purchases of this pack. Ownership and the payment state come from them: paid access
    // that has not ended wins; otherwise a waiting slip shows as "pending"; otherwise access that ran out shows as owned
    // with a past expiry (so the page offers "Buy again"); otherwise a turned-down slip shows as "rejected".
    private StudentStudyPackResponse toResponse(StudyPack pack, List<StudyPackItem> items,
            List<StudyPackPurchase> purchases, LocalDateTime now) {
        StudentStudyPackResponse response = new StudentStudyPackResponse();
        response.setId(pack.getStudyPackSeq());
        response.setName(pack.getStudyPackName());
        response.setDescription(pack.getStudyPackDescription() == null ? "" : pack.getStudyPackDescription());
        Tutor tutor = pack.getTutor();
        response.setTeacherName(tutor == null || tutor.getName() == null ? "" : tutor.getName());
        response.setGrade(pack.getGrade() == null ? "" : pack.getGrade());
        response.setSubject(pack.getSubject() == null ? "" : pack.getSubject());
        response.setPrice(pack.getStudyPackPrice() == null ? 0.0 : pack.getStudyPackPrice());
        response.setValidity(pack.getValidityType());
        response.setCustomDays(pack.getValidityDays());
        response.setCoverUrl(blank(pack.getStudyPackImage()) ? null : COVER_ADDRESS + pack.getStudyPackImage());

        StudyPackPurchase active = null;
        StudyPackPurchase lastPaid = null;
        StudyPackPurchase pending = null;
        StudyPackPurchase lastRejected = null;
        for (StudyPackPurchase purchase : purchases) {
            Integer status = purchase.getStatus();
            if (StudyPackPurchase.STATUS_PENDING.equals(status)) {
                pending = purchase;
            } else if (StudyPackPurchase.STATUS_PAID.equals(status)) {
                if (StudyPackAccessRules.isActive(purchase, now)
                        && (active == null || later(purchase.getExpiresDateTime(), active.getExpiresDateTime()))) {
                    active = purchase;
                }
                if (lastPaid == null || later(purchase.getExpiresDateTime(), lastPaid.getExpiresDateTime())) {
                    lastPaid = purchase;
                }
            } else if (StudyPackPurchase.STATUS_REJECTED.equals(status)) {
                if (lastRejected == null || later(purchase.getCreatedDateTime(), lastRejected.getCreatedDateTime())) {
                    lastRejected = purchase;
                }
            }
        }

        response.setOwned(false);
        if (active != null) {
            response.setOwned(true);
            response.setExpiresAt(active.getExpiresDateTime() == null ? null : active.getExpiresDateTime().toString());
        } else if (pending != null) {
            response.setPaymentStatus("pending");
        } else if (lastPaid != null) {
            response.setOwned(true);
            response.setExpiresAt(lastPaid.getExpiresDateTime() == null ? null : lastPaid.getExpiresDateTime().toString());
        } else if (lastRejected != null) {
            response.setPaymentStatus("rejected");
            response.setRejectionReason(lastRejected.getRejectionReason());
        }

        List<StudentStudyPackResponse.Item> itemResponses = new ArrayList<>();
        int totalDuration = 0;
        for (StudyPackItem item : items) {
            int minutes = item.getRecordingDurationMins() == null ? 0 : item.getRecordingDurationMins();
            totalDuration += minutes;

            StudentStudyPackResponse.Recording recording = new StudentStudyPackResponse.Recording();
            recording.setCode(item.getRecordingCode());
            recording.setTitle(item.getRecordingTitle());
            recording.setSubject(pack.getSubject() == null ? "" : pack.getSubject());
            recording.setMedium(item.getRecordingMedium() == null ? "" : item.getRecordingMedium());
            recording.setClassDate(item.getRecordingClassDate() == null ? null : item.getRecordingClassDate().toString());
            recording.setDurationMins(minutes);

            StudentStudyPackResponse.Item itemResponse = new StudentStudyPackResponse.Item();
            itemResponse.setRecordingCode(item.getRecordingCode());
            itemResponse.setTitle(item.getLessonTitle());
            itemResponse.setOrder(item.getDisplayOrder());
            itemResponse.setRecording(recording);
            itemResponses.add(itemResponse);
        }
        response.setItems(itemResponses);
        response.setSessions(itemResponses.size());
        response.setTotalDuration(totalDuration);
        return response;
    }

    // Small helpers ------------------------------------------------------

    // The signed-in student. Anyone else is refused.
    private Student currentStudent() {
        Object role = request.getAttribute("role");
        Object userId = request.getAttribute("userId");
        if (!"student".equals(role) || !(userId instanceof Integer)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only a student can use study packs here.");
        }
        Student student = studentRepository.findByStudentSeq((Integer) userId);
        if (student == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only a student can use study packs here.");
        }
        return student;
    }

    // true when a is later than b; a missing end time ("never ends") counts as the latest
    private boolean later(LocalDateTime a, LocalDateTime b) {
        if (a == null) {
            return b != null;
        }
        return b != null && a.isAfter(b);
    }

    private boolean blank(String value) {
        return value == null || value.isBlank();
    }
}
