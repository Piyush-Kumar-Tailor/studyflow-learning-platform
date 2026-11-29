package com.studyflow.backend.enrollment.entity;


import com.studyflow.backend.curriculum.entity.Lecture;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "daily_learning_activity",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uq_daily_learning_activity",
                        columnNames = {
                                "enrollment_id",
                                "lecture_id",
                                "activity_date"
                        }
                )
        },
        indexes = {
                @Index(
                        name = "idx_learning_activity_enrollment_date",
                        columnList = "enrollment_id, activity_date"
                ),
                @Index(
                        name = "idx_learning_activity_lecture",
                        columnList = "lecture_id"
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
public class DailyLearningActivity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "enrollment_id", nullable = false)
    private CourseEnrollment enrollment;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "lecture_id", nullable = false)
    private Lecture lecture;

    @Column(name = "activity_date", nullable = false)
    private LocalDate activityDate;

    @Column(name = "watched_seconds", nullable = false)
    private Integer watchedSeconds = 0;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
