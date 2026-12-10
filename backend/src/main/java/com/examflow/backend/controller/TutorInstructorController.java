package com.examflow.backend.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.examflow.backend.dto.GeneralResponse;
import com.examflow.backend.dto.InstructorAddRequest;
import com.examflow.backend.dto.InstructorAddResponse;
import com.examflow.backend.dto.InstructorLookupResponse;
import com.examflow.backend.dto.InstructorRowResponse;
import com.examflow.backend.dto.TutorClassOption;
import com.examflow.backend.service.TutorInstructorControllerManager;

/** Teacher -> Instructors page. Stays under /api/tutor/** so the existing tutor security rules apply. */
@RestController
@RequestMapping("/api/tutor/instructors")
@CrossOrigin(origins = "http://localhost:3000")
public class TutorInstructorController {

    private final TutorInstructorControllerManager manager;

    @Autowired
    public TutorInstructorController(TutorInstructorControllerManager manager) {
        this.manager = manager;
    }

    /** The signed-in teacher's instructors, newest first. */
    @GetMapping
    public List<InstructorRowResponse> getInstructors() {
        return manager.getInstructors();
    }

    /** The teacher's active classes (instructors get access to all of them). */
    @GetMapping("/classes")
    public List<TutorClassOption> getClasses() {
        return manager.getClasses();
    }

    /** "Find": who is behind this Instructor ID? */
    @GetMapping("/lookup/{instructorId}")
    public InstructorLookupResponse lookup(@PathVariable String instructorId) {
        return manager.lookupInstructor(instructorId);
    }

    @PostMapping
    public InstructorAddResponse add(@RequestBody InstructorAddRequest body) {
        return manager.addInstructor(body == null ? null : body.instructorId());
    }

    @DeleteMapping("/{instructorId}")
    public GeneralResponse remove(@PathVariable String instructorId) {
        return manager.removeInstructor(instructorId);
    }
}
