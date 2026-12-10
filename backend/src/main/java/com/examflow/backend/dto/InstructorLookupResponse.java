package com.examflow.backend.dto;

/**
 * The preview shown after "Find". Only what the teacher needs to confirm they have the right person:
 * name and a MASKED email. Lookups that fail return found=false with a message (HTTP 200), so the
 * message reaches the screen instead of a bare status code.
 */
public record InstructorLookupResponse(
        boolean found,
        String message,
        String id,
        String name,
        String email,
        String since,
        boolean alreadyAdded) {

    public static InstructorLookupResponse notFound(String message) {
        return new InstructorLookupResponse(false, message, null, null, null, null, false);
    }
}
