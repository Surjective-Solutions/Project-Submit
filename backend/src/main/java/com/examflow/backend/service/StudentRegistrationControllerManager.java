package com.examflow.backend.service;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.examflow.backend.dto.StudentEmailResendRequest;
import com.examflow.backend.dto.StudentEmailVerificationResponse;
import com.examflow.backend.dto.StudentEmailVerifyRequest;
import com.examflow.backend.dto.StudentSelfRegistrationRequest;
import com.examflow.backend.dto.StudentSelfRegistrationResponse;

// A student registering on their own and confirming their email. These are public (no login), unlike the admin
// registration in AdminControllerManager.
@Service
public interface StudentRegistrationControllerManager {

    StudentSelfRegistrationResponse register(StudentSelfRegistrationRequest registration, MultipartFile photo);

    StudentEmailVerificationResponse verifyEmail(StudentEmailVerifyRequest verification);

    StudentEmailVerificationResponse resendCode(StudentEmailResendRequest resend);

}
