package com.examflow.backend.service.serviceImpl;

import java.time.LocalDateTime;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.examflow.backend.dto.GeneralResponse;
import com.examflow.backend.dto.InstructorAddResponse;
import com.examflow.backend.dto.InstructorLookupResponse;
import com.examflow.backend.dto.InstructorRowResponse;
import com.examflow.backend.dto.TutorClassOption;
import com.examflow.backend.entity.Classes;
import com.examflow.backend.entity.Instructor;
import com.examflow.backend.entity.Tutor;
import com.examflow.backend.entity.TutorInstructor;
import com.examflow.backend.repository.ClassesRepository;
import com.examflow.backend.repository.InstructorRepository;
import com.examflow.backend.repository.TutorInstructorRepository;
import com.examflow.backend.repository.TutorRepository;
import com.examflow.backend.service.TutorInstructorControllerManager;

import jakarta.servlet.http.HttpServletRequest;

@Service
public class TutorInstructorControllerManagerImpl implements TutorInstructorControllerManager {

    // Status convention used across the project: 0 deleted, 1 inactive, 2 active.
    private static final int STATUS_ACTIVE = 2;
    private static final int STATUS_DELETED = 0;

    // The role the login token carries for a teacher (the same string the session code uses).
    private static final String TUTOR_ROLE = "tutor";

    // Instructor IDs are "INS" + at least 4 digits (INS0003). "3", "0003", "ins 0003" and "INS-0003" all mean INS0003.
    private static final Pattern ID_PATTERN = Pattern.compile("^(?:INS-?)?(\\d{1,6})$");

    // Lookups and adds share one small budget per teacher, so the Find box can't be used to scan for IDs.
    private static final int MAX_ATTEMPTS = 20;
    private static final long WINDOW_MS = 60_000L;
    private final ConcurrentHashMap<Integer, ArrayDeque<Long>> attempts = new ConcurrentHashMap<>();

    private final TutorRepository tutorRepository;
    private final InstructorRepository instructorRepository;
    private final TutorInstructorRepository tutorInstructorRepository;
    private final ClassesRepository classesRepository;
    private final HttpServletRequest request;

    @Autowired
    public TutorInstructorControllerManagerImpl(TutorRepository tutorRepository,
            InstructorRepository instructorRepository,
            TutorInstructorRepository tutorInstructorRepository,
            ClassesRepository classesRepository,
            HttpServletRequest request) {
        this.tutorRepository = tutorRepository;
        this.instructorRepository = instructorRepository;
        this.tutorInstructorRepository = tutorInstructorRepository;
        this.classesRepository = classesRepository;
        this.request = request;
    }

    // ---------------------------------------------------------------- list

    @Override
    public List<InstructorRowResponse> getInstructors() {
        Tutor tutor = currentTutor();
        List<TutorInstructor> relations = tutorInstructorRepository.findByTutorAndIsEngaged(tutor, true);

        List<TutorInstructor> visible = new ArrayList<>();
        for (TutorInstructor relation : relations) {
            Instructor instructor = relation.getInstructor();
            if (instructor != null && !Integer.valueOf(STATUS_DELETED).equals(instructor.getStatus())) {
                visible.add(relation);
            }
        }

        // newest first
        visible.sort(Comparator.comparing(TutorInstructor::getCreatedDateTime,
                Comparator.nullsLast(Comparator.reverseOrder())));

        List<InstructorRowResponse> rows = new ArrayList<>();
        for (TutorInstructor relation : visible) {
            rows.add(toRow(relation));
        }
        return rows;
    }

    @Override
    public List<TutorClassOption> getClasses() {
        Tutor tutor = currentTutor();
        List<TutorClassOption> options = new ArrayList<>();
        for (Classes aClass : classesRepository.findByStatusAndTutor(STATUS_ACTIVE, tutor)) {
            options.add(new TutorClassOption(aClass.getClassSeq(), aClass.getDisplayName()));
        }
        return options;
    }

    // -------------------------------------------------------------- lookup

    @Override
    public InstructorLookupResponse lookupInstructor(String instructorId) {
        Tutor tutor = currentTutor();

        if (!withinBudget(tutor.getTutorSeq())) {
            return InstructorLookupResponse.notFound("Too many lookups in a short time. Wait a minute and try again.");
        }

        Instructor instructor = findActiveInstructor(instructorId);
        if (instructor == null) {
            return InstructorLookupResponse.notFound(notFoundMessage(instructorId));
        }

        boolean alreadyAdded = !tutorInstructorRepository
                .findByTutorAndInstructorAndIsEngaged(tutor, instructor, true).isEmpty();

        // Preview only: name and a masked email. No phone, NIC, address or anything else.
        return new InstructorLookupResponse(true, null, instructor.getInstrutorNo(), instructor.getFullName(),
                maskEmail(instructor.getEmail()), null, alreadyAdded);
    }

    // ----------------------------------------------------------------- add

    @Override
    @Transactional
    public InstructorAddResponse addInstructor(String instructorId) {
        Tutor tutor = currentTutor();

        if (!withinBudget(tutor.getTutorSeq())) {
            return InstructorAddResponse.failure("Too many attempts in a short time. Wait a minute and try again.");
        }

        Instructor instructor = findActiveInstructor(instructorId);
        if (instructor == null) {
            return InstructorAddResponse.failure(notFoundMessage(instructorId));
        }

        if (!tutorInstructorRepository.findByTutorAndInstructorAndIsEngaged(tutor, instructor, true).isEmpty()) {
            return InstructorAddResponse.failure(instructor.getInstrutorNo() + " is already one of your instructors.");
        }

        String username = currentUsername();
        LocalDateTime now = LocalDateTime.now();

        // Re-adding someone who was removed earlier brings the old relation back instead of piling up duplicates.
        TutorInstructor relation;
        List<TutorInstructor> removed = tutorInstructorRepository
                .findByTutorAndInstructorAndIsEngaged(tutor, instructor, false);
        if (!removed.isEmpty()) {
            relation = removed.get(0);
        } else {
            relation = new TutorInstructor();
            relation.setTutor(tutor);
            relation.setInstructor(instructor);
            relation.setCreatedBy(username);
        }
        // "Added" always means the moment the teacher added them this time.
        relation.setCreatedDateTime(now);
        relation.setTutorStatus(STATUS_ACTIVE);
        relation.setInstructorStatus(STATUS_ACTIVE);
        relation.setIsEngaged(true);
        relation.setLastModifiedBy(username);
        relation.setLastModifiedDateTime(now);

        try {
            tutorInstructorRepository.saveAndFlush(relation);
        } catch (DataIntegrityViolationException e) {
            // two clicks at once, or a unique index doing its job
            return InstructorAddResponse.failure(instructor.getInstrutorNo() + " is already one of your instructors.");
        }

        return InstructorAddResponse.success(instructor.getFullName() + " was added.", toRow(relation));
    }

    // -------------------------------------------------------------- remove

    @Override
    @Transactional
    public GeneralResponse removeInstructor(String instructorId) {
        Tutor tutor = currentTutor();
        GeneralResponse response = new GeneralResponse();

        Instructor instructor = findInstructor(instructorId);
        if (instructor == null) {
            response.setIsSuccess(false);
            response.setMessage("That instructor is no longer on your list.");
            return response;
        }

        // Only this teacher's own relations are touched, so another teacher's instructor list is never affected.
        List<TutorInstructor> relations = tutorInstructorRepository
                .findByTutorAndInstructorAndIsEngaged(tutor, instructor, true);
        if (relations.isEmpty()) {
            response.setIsSuccess(false);
            response.setMessage("That instructor is no longer on your list.");
            return response;
        }

        String username = currentUsername();
        LocalDateTime now = LocalDateTime.now();
        for (TutorInstructor relation : relations) {
            // Soft removal: the row stays for history, and the instructor's access to this teacher's classes
            // ends on their next request, because the instructor side only trusts engaged relations.
            relation.setIsEngaged(false);
            relation.setLastModifiedBy(username);
            relation.setLastModifiedDateTime(now);
        }
        tutorInstructorRepository.saveAll(relations);

        response.setIsSuccess(true);
        response.setMessage(instructor.getFullName() + " was removed.");
        return response;
    }

    // ------------------------------------------------------------- helpers

    /** The signed-in teacher. Only a "tutor" token qualifies: another role's userId is not a tutor id. */
    private Tutor currentTutor() {
        Object role = request.getAttribute("role");
        Object userId = request.getAttribute("userId");
        if (!(userId instanceof Integer) || !TUTOR_ROLE.equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only teachers can manage instructors.");
        }
        Tutor tutor = tutorRepository.findByTutorSeq((Integer) userId);
        if (tutor == null || Integer.valueOf(STATUS_DELETED).equals(tutor.getStatus())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Teacher account not found.");
        }
        return tutor;
    }

    private String currentUsername() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null ? auth.getName() : String.valueOf(request.getAttribute("username"));
    }

    private InstructorRowResponse toRow(TutorInstructor relation) {
        Instructor instructor = relation.getInstructor();
        return new InstructorRowResponse(
                instructor.getInstrutorNo(),
                instructor.getFullName(),
                instructor.getEmail(),
                relation.getCreatedDateTime(),
                instructor.getLastActiveDateTime());
    }

    /** An instructor who can be added: exists and is active. Deleted or inactive accounts look like "not found". */
    private Instructor findActiveInstructor(String rawId) {
        Instructor instructor = findInstructor(rawId);
        if (instructor == null || !Integer.valueOf(STATUS_ACTIVE).equals(instructor.getStatus())) {
            return null;
        }
        return instructor;
    }

    private Instructor findInstructor(String rawId) {
        for (String candidate : idCandidates(rawId)) {
            Instructor instructor = instructorRepository.findByInstrutorNo(candidate);
            if (instructor != null) {
                return instructor;
            }
        }
        return null;
    }

    /**
     * The IDs to try for what the teacher typed. The usual form is INS0003 (digits padded to 4). Anything that
     * isn't "INS" + digits is tried as typed (upper-cased), so another ID format would still be found.
     */
    private List<String> idCandidates(String rawId) {
        String text = rawId == null ? "" : rawId.trim().toUpperCase(Locale.ROOT).replaceAll("\\s+", "");
        if (text.isEmpty() || text.length() > 30) {
            return List.of();
        }
        Set<String> candidates = new LinkedHashSet<>();
        Matcher match = ID_PATTERN.matcher(text);
        if (match.matches()) {
            String digits = match.group(1);
            candidates.add("INS" + "0".repeat(Math.max(0, 4 - digits.length())) + digits);
            candidates.add("INS" + digits);
        } else {
            candidates.add(text);
        }
        return new ArrayList<>(candidates);
    }

    private String notFoundMessage(String rawId) {
        List<String> candidates = idCandidates(rawId);
        String shown = candidates.isEmpty() ? "that ID" : "ID " + candidates.get(0);
        return "No instructor found with " + shown + ". Ask them to check the ID on their profile page.";
    }

    /** hasini.r@gmail.com -> ha\u2022\u2022\u2022\u2022@gmail.com (four bullet characters) */
    private String maskEmail(String email) {
        if (email == null) {
            return null;
        }
        int at = email.indexOf('@');
        if (at < 1) {
            return null;
        }
        String local = email.substring(0, at);
        return local.substring(0, Math.min(2, local.length())) + "\u2022\u2022\u2022\u2022" + email.substring(at);
    }

    /** At most MAX_ATTEMPTS lookups/adds per teacher per minute. */
    private boolean withinBudget(Integer tutorSeq) {
        long now = System.currentTimeMillis();
        ArrayDeque<Long> times = attempts.computeIfAbsent(tutorSeq, key -> new ArrayDeque<>());
        synchronized (times) {
            while (!times.isEmpty() && now - times.peekFirst() > WINDOW_MS) {
                times.pollFirst();
            }
            if (times.size() >= MAX_ATTEMPTS) {
                return false;
            }
            times.addLast(now);
            return true;
        }
    }
}
