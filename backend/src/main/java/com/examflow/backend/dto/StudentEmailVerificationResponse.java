package com.examflow.backend.dto;

// The answer to checking a code and to asking for a new one. `resendInSeconds` is how long the student must wait for another code.

public class StudentEmailVerificationResponse {

    private Boolean isSuccess;

    private String message;

    private Integer resendInSeconds;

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

    public Integer getResendInSeconds() {
        return resendInSeconds;
    }

    public void setResendInSeconds(Integer resendInSeconds) {
        this.resendInSeconds = resendInSeconds;
    }

}
