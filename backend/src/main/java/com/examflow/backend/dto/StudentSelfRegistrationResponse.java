package com.examflow.backend.dto;

// `field` names the form field a refusal is about (the sign-up page jumps back to it); empty for a general problem.
// `codeSent` says whether the email with the verification code went out.

public class StudentSelfRegistrationResponse {

    private Boolean isSuccess;

    private String message;

    private String field;

    private String studentId;

    private Boolean codeSent;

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

    public String getField() {
        return field;
    }

    public void setField(String field) {
        this.field = field;
    }

    public String getStudentId() {
        return studentId;
    }

    public void setStudentId(String studentId) {
        this.studentId = studentId;
    }

    public Boolean getCodeSent() {
        return codeSent;
    }

    public void setCodeSent(Boolean codeSent) {
        this.codeSent = codeSent;
    }

    public Integer getResendInSeconds() {
        return resendInSeconds;
    }

    public void setResendInSeconds(Integer resendInSeconds) {
        this.resendInSeconds = resendInSeconds;
    }

}
