package com.examflow.backend.service.serviceImpl;

import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.examflow.backend.dto.GeneralResponse;
import com.examflow.backend.dto.StudyPackPaymentResponse;
import com.examflow.backend.entity.Student;
import com.examflow.backend.entity.StudyPack;
import com.examflow.backend.entity.StudyPackPurchase;
import com.examflow.backend.entity.Tutor;
import com.examflow.backend.repository.StudyPackPurchaseRepository;
import com.examflow.backend.repository.StudyPackRepository;
import com.examflow.backend.service.FileStorageService;
import com.examflow.backend.service.StudyPackAccessRules;
import com.examflow.backend.service.StudyPackPaymentManager;

import jakarta.servlet.http.HttpServletRequest;

@Service
public class StudyPackPaymentManagerImpl implements StudyPackPaymentManager {

    private static final int MAX_REASON_LENGTH = 300;

    private final HttpServletRequest request;
    private final StudyPackPurchaseRepository studyPackPurchaseRepository;
    private final StudyPackRepository studyPackRepository;
    private final FileStorageService fileStorageService;

    @Autowired
    public StudyPackPaymentManagerImpl(HttpServletRequest request,
            StudyPackPurchaseRepository studyPackPurchaseRepository,
            StudyPackRepository studyPackRepository,
            FileStorageService fileStorageService) {
        this.request = request;
        this.studyPackPurchaseRepository = studyPackPurchaseRepository;
        this.studyPackRepository = studyPackRepository;
        this.fileStorageService = fileStorageService;
    }

    @Override
    @Transactional(readOnly = true)
    public List<StudyPackPaymentResponse> getPayments(String status) {
        requireAdmin();

        String wanted = status == null ? "pending" : status.trim().toLowerCase();
        Set<Integer> statuses;
        switch (wanted) {
            case "all":
                statuses = Set.of(StudyPackPurchase.STATUS_PENDING, StudyPackPurchase.STATUS_PAID,
                        StudyPackPurchase.STATUS_REJECTED);
                break;
            case "approved":
                statuses = Set.of(StudyPackPurchase.STATUS_PAID);
                break;
            case "rejected":
                statuses = Set.of(StudyPackPurchase.STATUS_REJECTED);
                break;
            default:
                statuses = Set.of(StudyPackPurchase.STATUS_PENDING);
        }

        List<StudyPackPaymentResponse> responses = new ArrayList<>();
        for (StudyPackPurchase purchase : studyPackPurchaseRepository.findByStatusInOrderByCreatedDateTimeAsc(statuses)) {
            responses.add(toResponse(purchase));
        }
        return responses;
    }

    @Override
    @Transactional(readOnly = true)
    public Path getSlip(Integer purchaseId) {
        requireAdmin();
        StudyPackPurchase purchase = purchaseId == null ? null : studyPackPurchaseRepository.findById(purchaseId).orElse(null);
        Path file = purchase == null ? null : fileStorageService.findStudyPackSlip(purchase.getSlipFile());
        if (file == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "There is no slip for this payment.");
        }
        return file;
    }

    @Override
    @Transactional
    public GeneralResponse approve(Integer purchaseId) {
        requireAdmin();
        StudyPackPurchase purchase = purchaseId == null ? null : studyPackPurchaseRepository.findById(purchaseId).orElse(null);
        if (purchase == null) {
            return result(false, "This payment no longer exists.");
        }
        if (!StudyPackPurchase.STATUS_PENDING.equals(purchase.getStatus())) {
            return result(false, "This payment has already been reviewed.");
        }

        LocalDateTime now = LocalDateTime.now();
        String admin = currentUsername();
        StudyPack pack = purchase.getStudyPack();

        // Access starts when the admin approves, not when the student sent the slip.
        purchase.setStatus(StudyPackPurchase.STATUS_PAID);
        purchase.setPurchasedDateTime(now);
        purchase.setExpiresDateTime(StudyPackAccessRules.expiryFor(pack, now));
        purchase.setRejectionReason(null);
        stamp(purchase, admin, now);
        studyPackPurchaseRepository.save(purchase);

        pack.setSoldCount((pack.getSoldCount() == null ? 0 : pack.getSoldCount()) + 1);
        studyPackRepository.save(pack);

        return result(true, "Payment approved. The student now has the study pack.");
    }

    @Override
    @Transactional
    public GeneralResponse reject(Integer purchaseId, String reason) {
        requireAdmin();
        StudyPackPurchase purchase = purchaseId == null ? null : studyPackPurchaseRepository.findById(purchaseId).orElse(null);
        if (purchase == null) {
            return result(false, "This payment no longer exists.");
        }
        if (!StudyPackPurchase.STATUS_PENDING.equals(purchase.getStatus())) {
            return result(false, "This payment has already been reviewed.");
        }
        String why = reason == null ? "" : reason.trim();
        if (why.isEmpty()) {
            return result(false, "Give the student a reason for rejecting the slip.");
        }
        if (why.length() > MAX_REASON_LENGTH) {
            return result(false, "The reason is too long. Keep it under " + MAX_REASON_LENGTH + " characters.");
        }

        purchase.setStatus(StudyPackPurchase.STATUS_REJECTED);
        purchase.setRejectionReason(why);
        stamp(purchase, currentUsername(), LocalDateTime.now());
        studyPackPurchaseRepository.save(purchase);

        return result(true, "Payment rejected.");
    }

    // Response -----------------------------------------------------------

    private StudyPackPaymentResponse toResponse(StudyPackPurchase purchase) {
        StudyPackPaymentResponse response = new StudyPackPaymentResponse();
        response.setId(purchase.getPurchaseSeq());

        Student student = purchase.getStudent();
        if (student != null) {
            response.setStudentId(student.getStudentSeq());
            String first = student.getFirstName() == null ? "" : student.getFirstName();
            String last = student.getLastName() == null ? "" : student.getLastName();
            response.setStudentName((first + " " + last).trim());
            response.setStudentContact(student.getContactNumber());
        }

        StudyPack pack = purchase.getStudyPack();
        if (pack != null) {
            response.setPackId(pack.getStudyPackSeq());
            response.setPackName(pack.getStudyPackName());
            Tutor tutor = pack.getTutor();
            response.setTeacherName(tutor == null ? "" : tutor.getName());
        }

        response.setAmount(purchase.getPricePaid());
        response.setMethod(purchase.getPaymentMethod());
        response.setReference(purchase.getPaymentReference());
        response.setStatus(StudyPackPurchase.STATUS_PAID.equals(purchase.getStatus()) ? "approved"
                : StudyPackPurchase.STATUS_REJECTED.equals(purchase.getStatus()) ? "rejected" : "pending");
        response.setRejectionReason(purchase.getRejectionReason());
        response.setSubmittedAt(text(purchase.getCreatedDateTime()));
        response.setReviewedAt(text(purchase.getReviewedDateTime()));
        response.setReviewedBy(purchase.getReviewedBy());
        response.setExpiresAt(text(purchase.getExpiresDateTime()));
        response.setSlipUrl(purchase.getSlipFile() == null ? null
                : "/api/study-pack-payment/" + purchase.getPurchaseSeq() + "/slip");
        return response;
    }

    // Small helpers ------------------------------------------------------

    private void requireAdmin() {
        if (!"admin".equals(request.getAttribute("role"))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only an admin can review study pack payments.");
        }
    }

    private String currentUsername() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null ? auth.getName() : "SYSTEM";
    }

    private void stamp(StudyPackPurchase purchase, String admin, LocalDateTime now) {
        purchase.setReviewedBy(admin);
        purchase.setReviewedDateTime(now);
        purchase.setLastModifiedBy(admin);
        purchase.setLastModifiedDateTime(now);
    }

    private String text(LocalDateTime value) {
        return value == null ? null : value.toString();
    }

    private GeneralResponse result(boolean success, String message) {
        GeneralResponse response = new GeneralResponse();
        response.setIsSuccess(success);
        response.setMessage(message);
        return response;
    }
}
