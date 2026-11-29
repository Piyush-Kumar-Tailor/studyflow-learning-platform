package com.studyflow.backend.dashboard.controller;

import com.studyflow.backend.dashboard.dto.StudentDashboardResponse;
import com.studyflow.backend.dashboard.dto.StudentLearningAnalyticsResponse;
import com.studyflow.backend.dashboard.service.StudentDashboardService;
import com.studyflow.backend.dashboard.service.StudentLearningAnalyticsService;
import com.studyflow.backend.user.entity.AppUser;
import org.springframework.security.core.annotation.AuthenticationPrincipal;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.studyflow.backend.dashboard.dto.StudentQuizAnalyticsResponse;

@RestController
@RequestMapping("/api/v1/me/dashboard")
public class StudentDashboardController {

    private final StudentDashboardService dashboardService;
    private final StudentLearningAnalyticsService learningAnalyticsService;

    public StudentDashboardController(
            StudentDashboardService dashboardService,
            StudentLearningAnalyticsService learningAnalyticsService
    ) {
        this.dashboardService = dashboardService;
        this.learningAnalyticsService = learningAnalyticsService;
    }

    @GetMapping
    public ResponseEntity<StudentDashboardResponse> getDashboard(
            Authentication authentication
    ) {
        AppUser user = (AppUser) authentication.getPrincipal();

        StudentDashboardResponse response =
                dashboardService.getDashboard(user.getId());

        return ResponseEntity.ok(response);
    }

    @GetMapping("/learning-analytics")
    public ResponseEntity<StudentLearningAnalyticsResponse> getLearningAnalytics(
            @AuthenticationPrincipal AppUser user
    ) {
        return ResponseEntity.ok(
                learningAnalyticsService.getLearningAnalytics(user.getId())
        );
    }

    @GetMapping("/quiz-analytics")
    public ResponseEntity<StudentQuizAnalyticsResponse> getQuizAnalytics(
            Authentication authentication
    ) {
        AppUser user = (AppUser) authentication.getPrincipal();

        StudentQuizAnalyticsResponse response =
                dashboardService.getQuizAnalytics(user.getId());

        return ResponseEntity.ok(response);
    }
}