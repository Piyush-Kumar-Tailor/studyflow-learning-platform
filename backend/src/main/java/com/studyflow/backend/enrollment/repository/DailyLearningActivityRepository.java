package com.studyflow.backend.enrollment.repository;


import com.studyflow.backend.enrollment.entity.DailyLearningActivity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.time.LocalDate;
import org.springframework.data.repository.query.Param;

public interface DailyLearningActivityRepository
        extends JpaRepository<DailyLearningActivity, Long> {

    // Find activity for a particular lecture on a particular day
    Optional<DailyLearningActivity>
    findByEnrollment_IdAndLecture_IdAndActivityDate(
            Long enrollmentId,
            Long lectureId,
            LocalDate activityDate
    );

    interface DailyActivityProjection {
        LocalDate getActivityDate();
        Long getWatchedSeconds();
    }


    // Get daily activity history for an enrollment
    List<DailyLearningActivity>
    findByEnrollment_IdAndActivityDateBetweenOrderByActivityDateAsc(
            Long enrollmentId,
            LocalDate startDate,
            LocalDate endDate
    );

    @Query("""
    SELECT COALESCE(SUM(a.watchedSeconds), 0)
    FROM DailyLearningActivity a
    WHERE a.enrollment.user.id = :userId
    """)
    Long getTotalStudySecondsByUserId(@Param("userId") Long userId);

    @Query("""
    SELECT DISTINCT a.activityDate
    FROM DailyLearningActivity a
    WHERE a.enrollment.user.id = :userId
    ORDER BY a.activityDate ASC
    """)
    List<LocalDate> findDistinctActivityDatesByUserId(
            @Param("userId") Long userId
    );

    @Query("""
    SELECT
        a.activityDate AS activityDate,
        SUM(a.watchedSeconds) AS watchedSeconds
    FROM DailyLearningActivity a
    WHERE a.enrollment.user.id = :userId
      AND a.activityDate BETWEEN :startDate AND :endDate
    GROUP BY a.activityDate
    ORDER BY a.activityDate ASC
    """)
    List<DailyActivityProjection> findDailyActivityByUserId(
            @Param("userId") Long userId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );

    // Get all lecture activities for an enrollment
    List<DailyLearningActivity>
    findByEnrollment_IdOrderByActivityDateDesc(Long enrollmentId);

    // Calculate total watched seconds within a date range
    @Query("""
        SELECT COALESCE(SUM(a.watchedSeconds), 0)
        FROM DailyLearningActivity a
        WHERE a.enrollment.id = :enrollmentId
          AND a.activityDate BETWEEN :startDate AND :endDate
    """)
    Long getTotalWatchedSeconds(
            @Param("enrollmentId") Long enrollmentId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );
}
