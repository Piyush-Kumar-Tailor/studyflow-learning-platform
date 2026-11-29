package com.studyflow.backend.dashboard.dto;

import java.time.LocalDate;
import java.util.List;

public record StudentLearningAnalyticsResponse(
        long totalStudySeconds,
        long totalStudyMinutes,
        long activeDays,
        long currentStreak,
        long longestStreak,
        List<DailyActivity> dailyActivity
) {

    public record DailyActivity(
            LocalDate date,
            long watchedSeconds,
            long watchedMinutes
    ) {}
}