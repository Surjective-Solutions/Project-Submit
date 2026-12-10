package com.examflow.backend.service;

import java.util.List;

import com.examflow.backend.dto.GeneralResponse;
import com.examflow.backend.dto.InstructorAddResponse;
import com.examflow.backend.dto.InstructorLookupResponse;
import com.examflow.backend.dto.InstructorRowResponse;
import com.examflow.backend.dto.TutorClassOption;

/**
 * The teacher's Instructors page. Everything here acts for the signed-in teacher only: the teacher is
 * taken from the login token, never from an id sent by the browser.
 */
public interface TutorInstructorControllerManager {

    List<InstructorRowResponse> getInstructors();

    List<TutorClassOption> getClasses();

    InstructorLookupResponse lookupInstructor(String instructorId);

    InstructorAddResponse addInstructor(String instructorId);

    GeneralResponse removeInstructor(String instructorId);
}
