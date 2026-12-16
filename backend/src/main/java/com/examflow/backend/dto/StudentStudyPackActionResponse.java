package com.examflow.backend.dto;

// The answer to a student's "pay online" or "send my bank slip": whether it worked, a message that is safe to show, and
// the pack as it now stands for this student (owned, or waiting for approval).
// paymentUrl is for a real payment gateway later: where to send the student to pay. It is null today.
public class StudentStudyPackActionResponse {

    private Boolean isSuccess;
    private String message;
    private String paymentUrl;
    private StudentStudyPackResponse pack;

    public Boolean getIsSuccess() {
        return isSuccess;
    }

    public void setIsSuccess(Boolean isSuccess) {
        this.isSuccess = isSuccess;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public String getPaymentUrl() {
        return paymentUrl;
    }

    public void setPaymentUrl(String paymentUrl) {
        this.paymentUrl = paymentUrl;
    }

    public StudentStudyPackResponse getPack() {
        return pack;
    }

    public void setPack(StudentStudyPackResponse pack) {
        this.pack = pack;
    }
}
