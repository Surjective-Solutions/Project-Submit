package com.examflow.backend.dto;

import java.time.LocalDateTime;

/**
 * One row of the teacher's Instructors table.
 * instructorId is the public Instructor ID (instructor.instructor_no), never the database key.
 */
public record InstructorRowResponse(
        String instructorId,
        String name,
        String email,
        LocalDateTime addedAt,
        LocalDateTime lastActiveAt) {
}
