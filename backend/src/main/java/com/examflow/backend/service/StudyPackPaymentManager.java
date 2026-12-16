package com.examflow.backend.service;

import java.nio.file.Path;
import java.util.List;

import com.examflow.backend.dto.GeneralResponse;
import com.examflow.backend.dto.StudyPackPaymentResponse;

// The admin's side of study pack payments: seeing the bank transfer slips and approving or rejecting them.
public interface StudyPackPaymentManager {

    // status is "pending" (the default), "approved", "rejected" or "all".
    List<StudyPackPaymentResponse> getPayments(String status);

    // The stored slip file of a purchase.
    Path getSlip(Integer purchaseId);

    // Pending -> paid: the student gets access and the pack's sold count goes up.
    GeneralResponse approve(Integer purchaseId);

    // Pending -> rejected, with the reason the student will see.
    GeneralResponse reject(Integer purchaseId, String reason);
}
