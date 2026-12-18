package com.examflow.backend.repository;

import java.util.List;

import com.examflow.backend.entity.Instructor;
import com.examflow.backend.entity.OtpConfiguration;
import com.examflow.backend.entity.Student;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OtpConfigurationRepository extends JpaRepository<OtpConfiguration, Integer> {

    OtpConfiguration findByContactNumberAndStatus(String contactNumber, Integer status);

    OtpConfiguration findByContactNumberAndStatusAndInstructor(String contactNumber, Integer status,
            Instructor instructor);

    // The student codes below never touch the instructor ones: they all require a student on the row.

    // The newest live code for this email that belongs to a student.
    OtpConfiguration findFirstByEmailIgnoreCaseAndStatusAndStudentIsNotNullOrderByOtpConfigSeqDesc(String email,
            Integer status);

    List<OtpConfiguration> findByStudentAndStatus(Student student, Integer status);

    // The latest code sent to this student, live or not (for the wait between resends).
    OtpConfiguration findFirstByStudentOrderByOtpConfigSeqDesc(Student student);

}
