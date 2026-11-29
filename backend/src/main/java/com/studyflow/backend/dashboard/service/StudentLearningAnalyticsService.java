package com.studyflow.backend.dashboard.service;

import com.studyflow.backend.dashboard.dto.StudentLearningAnalyticsResponse;
import com.studyflow.backend.enrollment.repository.DailyLearningActivityRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class StudentLearningAnalyticsService {

    private final DailyLearningActivityRepository activityRepository;

    @Transactional(readOnly = true)
    public StudentLearningAnalyticsResponse getLearningAnalytics(Long userId) {

        LocalDate today = LocalDate.now();
        LocalDate startDate = today.minusDays(29);

        Long totalSecondsValue =
                activityRepository.getTotalStudySecondsByUserId(userId);

        long totalSeconds =
                totalSecondsValue != null ? totalSecondsValue : 0L;

        List<LocalDate> activityDates =
                activityRepository.findDistinctActivityDatesByUserId(userId);

        long activeDays = activityDates.size();

        long currentStreak = calculateCurrentStreak(activityDates, today);

        long longestStreak = calculateLongestStreak(activityDates);

        List<StudentLearningAnalyticsResponse.DailyActivity> dailyActivity =
                activityRepository.findDailyActivityByUserId(
                                userId, startDate, today
                        ).stream()
                        .map(activity -> {
                            long seconds = activity.getWatchedSeconds();

                            return new StudentLearningAnalyticsResponse.DailyActivity(
                                    activity.getActivityDate(),
                                    seconds,
                                    seconds / 60
                            );
                        })
                        .toList();

        return new StudentLearningAnalyticsResponse(
                totalSeconds,
                totalSeconds / 60,
                activeDays,
                currentStreak,
                longestStreak,
                dailyActivity
        );
    }

    private long calculateCurrentStreak(
            List<LocalDate> dates,
            LocalDate today
    ) {
        if (dates.isEmpty()) return 0;

        LocalDate lastActivity = dates.get(dates.size() - 1);

        if (!lastActivity.equals(today)
                && !lastActivity.equals(today.minusDays(1))) {
            return 0;
        }

        return calculateStreakFromLatest(dates);
    }

    private long calculateLongestStreak(List<LocalDate> dates) {

        if (dates.isEmpty()) return 0;

        long longest = 1;
        long current = 1;

        for (int i = 1; i < dates.size(); i++) {

            if (dates.get(i).equals(dates.get(i - 1).plusDays(1))) {
                current++;
            } else {
                current = 1;
            }

            longest = Math.max(longest, current);
        }

        return longest;
    }

    private long calculateStreakFromLatest(List<LocalDate> dates) {

        long streak = 1;

        for (int i = dates.size() - 1; i > 0; i--) {

            if (dates.get(i).equals(dates.get(i - 1).plusDays(1))) {
                streak++;
            } else {
                break;
            }
        }

        return streak;
    }
}