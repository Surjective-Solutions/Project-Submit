package com.examflow.backend.controller;

import java.nio.file.Path;
import java.util.List;
import java.util.Locale;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.examflow.backend.dto.GeneralResponse;
import com.examflow.backend.dto.StudyPackPaymentResponse;
import com.examflow.backend.service.StudyPackPaymentManager;

// The admin's study pack payments: the bank transfer slips waiting for approval. Only an admin gets in (the service
// checks the role).
@RestController
@RequestMapping("/api/study-pack-payment")
@CrossOrigin(origins = "http://localhost:3000")
public class StudyPackPaymentController {

    private final StudyPackPaymentManager studyPackPaymentManager;

    @Autowired
    public StudyPackPaymentController(StudyPackPaymentManager studyPackPaymentManager) {
        this.studyPackPaymentManager = studyPackPaymentManager;
    }

    // status: pending (default), approved, rejected or all
    @GetMapping("/list")
    public List<StudyPackPaymentResponse> getPayments(@RequestParam(required = false) String status) {
        return studyPackPaymentManager.getPayments(status);
    }

    // The slip file. It needs the admin's token, so the page fetches it with that token and shows the result; it can't be
    // opened by a plain link.
    @GetMapping("/{id}/slip")
    public ResponseEntity<Resource> getSlip(@PathVariable Integer id) {
        Path file = studyPackPaymentManager.getSlip(id);
        String name = file.getFileName().toString().toLowerCase(Locale.ROOT);
        MediaType type = name.endsWith(".pdf") ? MediaType.APPLICATION_PDF
                : name.endsWith(".png") ? MediaType.IMAGE_PNG
                : name.endsWith(".webp") ? MediaType.parseMediaType("image/webp")
                : MediaType.IMAGE_JPEG;
        return ResponseEntity.ok()
                .contentType(type)
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"slip-" + id + name.substring(name.lastIndexOf('.')) + "\"")
                .body(new FileSystemResource(file));
    }

    @PutMapping("/{id}/approve")
    public GeneralResponse approve(@PathVariable Integer id) {
        return studyPackPaymentManager.approve(id);
    }

    // The reason is shown to the student.
    @PutMapping("/{id}/reject")
    public GeneralResponse reject(@PathVariable Integer id, @RequestParam(required = false) String reason) {
        return studyPackPaymentManager.reject(id, reason);
    }
}
