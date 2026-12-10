package com.examflow.backend.dto;

/** Result of adding an instructor. Same isSuccess / message shape as GeneralResponse, plus the new table row. */
public class InstructorAddResponse {

    private Boolean isSuccess;
    private String message;
    private InstructorRowResponse instructor;

    public static InstructorAddResponse failure(String message) {
        InstructorAddResponse response = new InstructorAddResponse();
        response.isSuccess = false;
        response.message = message;
        return response;
    }

    public static InstructorAddResponse success(String message, InstructorRowResponse instructor) {
        InstructorAddResponse response = new InstructorAddResponse();
        response.isSuccess = true;
        response.message = message;
        response.instructor = instructor;
        return response;
    }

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

    public InstructorRowResponse getInstructor() {
        return instructor;
    }

    public void setInstructor(InstructorRowResponse instructor) {
        this.instructor = instructor;
    }
}
