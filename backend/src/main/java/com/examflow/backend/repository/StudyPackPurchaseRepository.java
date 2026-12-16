package com.examflow.backend.repository;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.examflow.backend.entity.Student;
import com.examflow.backend.entity.StudyPack;
import com.examflow.backend.entity.StudyPackPurchase;

public interface StudyPackPurchaseRepository extends JpaRepository<StudyPackPurchase, Integer> {

    // Everything one student has bought or sent a slip for.
    List<StudyPackPurchase> findByStudent(Student student);

    // The same, for one pack.
    List<StudyPackPurchase> findByStudentAndStudyPack(Student student, StudyPack studyPack);

    // The purchases in these statuses (an admin's list), the oldest first so the longest-waiting slip is on top.
    List<StudyPackPurchase> findByStatusInOrderByCreatedDateTimeAsc(Collection<Integer> statuses);
}
