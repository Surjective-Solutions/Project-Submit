package com.examflow.backend.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

// One student buying one study pack. A bank transfer starts as PENDING (the slip is waiting for an admin) and becomes PAID
// when approved or REJECTED when not. An online payment goes straight to PAID. The student can watch the pack while a PAID
// row has not passed expiresDateTime. Buying the same pack again later (after it expired) adds a new row.
@Entity
@Table(name = "study_pack_purchase")
public class StudyPackPurchase {

    public static final Integer STATUS_PENDING = 1;
    public static final Integer STATUS_PAID = 2;
    public static final Integer STATUS_REJECTED = 3;

    public static final String METHOD_BANK = "bank";
    public static final String METHOD_ONLINE = "online";

    private Integer purchaseSeq;

    private Student student;

    private StudyPack studyPack;

    // what the student agreed to pay: the pack's price at that moment
    private Double pricePaid;

    // "bank" or "online"
    private String paymentMethod;

    // what the student wrote on the transfer (for a bank transfer)
    private String paymentReference;

    // file name of the slip inside the private slip folder (bank transfer only)
    private String slipFile;

    // 1 = pending, 2 = paid, 3 = rejected
    private Integer status;

    private String rejectionReason;

    // when the access started (set when the purchase is paid or approved)
    private LocalDateTime purchasedDateTime;

    // when the access ends; null would mean it never ends
    private LocalDateTime expiresDateTime;

    private String reviewedBy;

    private LocalDateTime reviewedDateTime;

    private LocalDateTime createdDateTime;

    private LocalDateTime lastModifiedDateTime;

    private String createdBy;

    private String lastModifiedBy;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "purchase_seq")
    public Integer getPurchaseSeq() {
        return purchaseSeq;
    }

    public void setPurchaseSeq(Integer purchaseSeq) {
        this.purchaseSeq = purchaseSeq;
    }

    @ManyToOne
    @JoinColumn(name = "student_seq", nullable = false)
    public Student getStudent() {
        return student;
    }

    public void setStudent(Student student) {
        this.student = student;
    }

    @ManyToOne
    @JoinColumn(name = "study_pack_seq", nullable = false)
    public StudyPack getStudyPack() {
        return studyPack;
    }

    public void setStudyPack(StudyPack studyPack) {
        this.studyPack = studyPack;
    }

    @Column(name = "price_paid")
    public Double getPricePaid() {
        return pricePaid;
    }

    public void setPricePaid(Double pricePaid) {
        this.pricePaid = pricePaid;
    }

    @Column(name = "payment_method", length = 20)
    public String getPaymentMethod() {
        return paymentMethod;
    }

    public void setPaymentMethod(String paymentMethod) {
        this.paymentMethod = paymentMethod;
    }

    @Column(name = "payment_reference", length = 60)
    public String getPaymentReference() {
        return paymentReference;
    }

    public void setPaymentReference(String paymentReference) {
        this.paymentReference = paymentReference;
    }

    @Column(name = "slip_file")
    public String getSlipFile() {
        return slipFile;
    }

    public void setSlipFile(String slipFile) {
        this.slipFile = slipFile;
    }

    @Column(name = "status")
    public Integer getStatus() {
        return status;
    }

    public void setStatus(Integer status) {
        this.status = status;
    }

    @Column(name = "rejection_reason", length = 300)
    public String getRejectionReason() {
        return rejectionReason;
    }

    public void setRejectionReason(String rejectionReason) {
        this.rejectionReason = rejectionReason;
    }

    @Column(name = "purchased_date_time")
    public LocalDateTime getPurchasedDateTime() {
        return purchasedDateTime;
    }

    public void setPurchasedDateTime(LocalDateTime purchasedDateTime) {
        this.purchasedDateTime = purchasedDateTime;
    }

    @Column(name = "expires_date_time")
    public LocalDateTime getExpiresDateTime() {
        return expiresDateTime;
    }

    public void setExpiresDateTime(LocalDateTime expiresDateTime) {
        this.expiresDateTime = expiresDateTime;
    }

    @Column(name = "reviewed_by")
    public String getReviewedBy() {
        return reviewedBy;
    }

    public void setReviewedBy(String reviewedBy) {
        this.reviewedBy = reviewedBy;
    }

    @Column(name = "reviewed_date_time")
    public LocalDateTime getReviewedDateTime() {
        return reviewedDateTime;
    }

    public void setReviewedDateTime(LocalDateTime reviewedDateTime) {
        this.reviewedDateTime = reviewedDateTime;
    }

    @Column(name = "createdDateTime")
    public LocalDateTime getCreatedDateTime() {
        return createdDateTime;
    }

    public void setCreatedDateTime(LocalDateTime createdDateTime) {
        this.createdDateTime = createdDateTime;
    }

    @Column(name = "lastModifiedDateTime")
    public LocalDateTime getLastModifiedDateTime() {
        return lastModifiedDateTime;
    }

    public void setLastModifiedDateTime(LocalDateTime lastModifiedDateTime) {
        this.lastModifiedDateTime = lastModifiedDateTime;
    }

    @Column(name = "createdBy")
    public String getCreatedBy() {
        return createdBy;
    }

    public void setCreatedBy(String createdBy) {
        this.createdBy = createdBy;
    }

    @Column(name = "lastModifiedBy")
    public String getLastModifiedBy() {
        return lastModifiedBy;
    }

    public void setLastModifiedBy(String lastModifiedBy) {
        this.lastModifiedBy = lastModifiedBy;
    }

}
