package com.studyflow.backend.dashboard.dto;

import com.studyflow.backend.quiz.enums.QuizAttemptStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record StudentQuizAnalyticsResponse(

        long totalAttempts,

        long passedAttempts,

        long failedAttempts,

        double passRate,

        BigDecimal averagePercentage,

        List<RecentQuizAttempt> recentAttempts

) {

    public record RecentQuizAttempt(

            Long attemptId,

            Long quizId,

            String quizTitle,

            BigDecimal score,

            BigDecimal totalMarks,

            BigDecimal percentage,

            boolean passed,

            QuizAttemptStatus status,

            LocalDateTime submittedAt

    ) {

    }

}