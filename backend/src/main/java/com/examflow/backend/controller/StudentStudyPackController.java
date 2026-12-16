package com.examflow.backend.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.examflow.backend.dto.StudentRecordingAccessResponse;
import com.examflow.backend.dto.StudentStudyPackActionResponse;
import com.examflow.backend.dto.StudentStudyPackResponse;
import com.examflow.backend.service.StudentStudyPackManager;

// The student's Study Packs page. Only a signed-in student gets in (the service checks the role).
@RestController
@RequestMapping("/api/student/study-packs")
@CrossOrigin(origins = "http://localhost:3000")
public class StudentStudyPackController {

    private final StudentStudyPackManager studentStudyPackManager;

    @Autowired
    public StudentStudyPackController(StudentStudyPackManager studentStudyPackManager) {
        this.studentStudyPackManager = studentStudyPackManager;
    }

    // Packs on sale (and the ones this student owns), each with their own ownership and payment state.
    @GetMapping
    public List<StudentStudyPackResponse> getStudyPacks() {
        return studentStudyPackManager.getStudyPacks();
    }

    @PostMapping("/{id}/pay-online")
    public StudentStudyPackActionResponse payOnline(@PathVariable Integer id) {
        return studentStudyPackManager.payOnline(id);
    }

    // Multipart: `slip` (photo or PDF) and `reference` (what the student wrote on the transfer).
    @PostMapping("/{id}/bank-transfer")
    public StudentStudyPackActionResponse submitBankTransfer(@PathVariable Integer id,
            @RequestParam(value = "slip", required = false) MultipartFile slip,
            @RequestParam(value = "reference", required = false) String reference) {
        return studentStudyPackManager.submitBankTransfer(id, slip, reference);
    }

    // The video address of one session, for a pack the student owns.
    @GetMapping("/{id}/recordings/{code}")
    public StudentRecordingAccessResponse getRecording(@PathVariable Integer id, @PathVariable String code) {
        return studentStudyPackManager.getRecording(id, code);
    }
}
