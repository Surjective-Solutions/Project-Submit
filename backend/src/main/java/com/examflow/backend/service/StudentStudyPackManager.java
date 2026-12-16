package com.examflow.backend.service;

import java.util.List;

import org.springframework.web.multipart.MultipartFile;

import com.examflow.backend.dto.StudentRecordingAccessResponse;
import com.examflow.backend.dto.StudentStudyPackActionResponse;
import com.examflow.backend.dto.StudentStudyPackResponse;

// What a signed-in student can do with study packs.
public interface StudentStudyPackManager {

    // Every pack on sale, plus the packs the student bought that are no longer on sale, each with this student's
    // ownership and payment state.
    List<StudentStudyPackResponse> getStudyPacks();

    // Online payment. Until a real payment gateway is connected this only works when
    // studypack.online-payment.test-mode=true, and then it records the purchase as paid at once.
    StudentStudyPackActionResponse payOnline(Integer packId);

    // A bank transfer: the slip is saved and the purchase waits for an admin to approve it.
    StudentStudyPackActionResponse submitBankTransfer(Integer packId, MultipartFile slip, String reference);

    // The video address of one session, only for a pack the student owns and whose access has not ended.
    StudentRecordingAccessResponse getRecording(Integer packId, String recordingCode);
}
