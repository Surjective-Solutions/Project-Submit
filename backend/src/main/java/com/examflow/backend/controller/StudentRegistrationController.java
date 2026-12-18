package com.examflow.backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.examflow.backend.dto.StudentEmailResendRequest;
import com.examflow.backend.dto.StudentEmailVerificationResponse;
import com.examflow.backend.dto.StudentEmailVerifyRequest;
import com.examflow.backend.dto.StudentSelfRegistrationRequest;
import com.examflow.backend.dto.StudentSelfRegistrationResponse;
import com.examflow.backend.service.StudentRegistrationControllerManager;

// The public student sign-up. Everything under /api/auth is open in SecurityConfig, which is what these need.
@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "http://localhost:3000")
public class StudentRegistrationController {

    private final StudentRegistrationControllerManager studentRegistrationControllerManager;

    @Autowired
    public StudentRegistrationController(StudentRegistrationControllerManager studentRegistrationControllerManager) {
        this.studentRegistrationControllerManager = studentRegistrationControllerManager;
    }

    // Multipart, because the student's photo travels with the form.
    @PostMapping("/student-register")
    public StudentSelfRegistrationResponse register(
            @ModelAttribute StudentSelfRegistrationRequest registrationRequest,
            @RequestParam(required = false) MultipartFile photo) {
        return studentRegistrationControllerManager.register(registrationRequest, photo);
    }

    @PostMapping("/student-verify-email")
    public StudentEmailVerificationResponse verifyEmail(@RequestBody StudentEmailVerifyRequest verifyRequest) {
        return studentRegistrationControllerManager.verifyEmail(verifyRequest);
    }

    @PostMapping("/student-resend-code")
    public StudentEmailVerificationResponse resendCode(@RequestBody StudentEmailResendRequest resendRequest) {
        return studentRegistrationControllerManager.resendCode(resendRequest);
    }
}
