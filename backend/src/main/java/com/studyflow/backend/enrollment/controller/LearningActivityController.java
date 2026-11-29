
package com.studyflow.backend.enrollment.controller;

import com.studyflow.backend.enrollment.dto.RecordLearningActivityRequest;
import com.studyflow.backend.enrollment.service.LearningActivityService;
import com.studyflow.backend.user.entity.AppUser;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/me")
public class LearningActivityController {

    private final LearningActivityService activityService;

    public LearningActivityController(
            LearningActivityService activityService
    ) {
        this.activityService = activityService;
    }

    @PostMapping(
            "/enrollments/{enrollmentId}/lectures/{lectureId}/activity"
    )
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void recordLearningActivity(
            @PathVariable Long enrollmentId,
            @PathVariable Long lectureId,
            @Valid @RequestBody RecordLearningActivityRequest request,
            @AuthenticationPrincipal AppUser user
    ) {
        activityService.recordWatchedTime(
                user.getId(),
                enrollmentId,
                lectureId,
                request.watchedSeconds()
        );
    }
}
