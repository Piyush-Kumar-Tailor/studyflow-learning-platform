
package com.studyflow.backend.enrollment.service;

import com.studyflow.backend.course.entity.Course;
import com.studyflow.backend.curriculum.entity.CourseModule;
import com.studyflow.backend.curriculum.entity.Lecture;
import com.studyflow.backend.curriculum.repository.LectureRepository;
import com.studyflow.backend.enrollment.entity.CourseEnrollment;
import com.studyflow.backend.enrollment.entity.DailyLearningActivity;
import com.studyflow.backend.enrollment.enums.EnrollmentStatus;
import com.studyflow.backend.enrollment.repository.CourseEnrollmentRepository;
import com.studyflow.backend.enrollment.repository.DailyLearningActivityRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;

@Service
public class LearningActivityService {

    private final CourseEnrollmentRepository enrollmentRepository;
    private final LectureRepository lectureRepository;
    private final DailyLearningActivityRepository activityRepository;

    public LearningActivityService(
            CourseEnrollmentRepository enrollmentRepository,
            LectureRepository lectureRepository,
            DailyLearningActivityRepository activityRepository
    ) {
        this.enrollmentRepository = enrollmentRepository;
        this.lectureRepository = lectureRepository;
        this.activityRepository = activityRepository;
    }

    @Transactional
    public void recordWatchedTime(
            Long userId,
            Long enrollmentId,
            Long lectureId,
            Integer watchedSeconds
    ) {

        // Validate watched time
        if (watchedSeconds == null
                || watchedSeconds < 1
                || watchedSeconds > 30) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Watched time must be between 1 and 30 seconds"
            );
        }

        // Verify enrollment ownership
        CourseEnrollment enrollment = enrollmentRepository
                .findByIdAndUserId(enrollmentId, userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Enrollment not found"
                ));

        // Only active enrollments can record learning activity
        if (enrollment.getStatus() != EnrollmentStatus.IN_PROGRESS) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Learning activity can only be recorded for active enrollments"
            );
        }

        // Find lecture
        Lecture lecture = lectureRepository.findById(lectureId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Lecture not found"
                ));

        CourseModule module = lecture.getModule();
        Course course = module.getCourse();

        // Verify lecture availability
        if (!lecture.isPublished()
                || !module.isPublished()
                || !course.isActive()) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Lecture is unavailable"
            );
        }

        // Verify lecture belongs to enrolled course
        if (!enrollment.getCourse().getId().equals(course.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Lecture does not belong to this enrollment's course"
            );
        }

        // Get or create today's activity record
        LocalDate today = LocalDate.now();

        DailyLearningActivity activity = activityRepository
                .findByEnrollment_IdAndLecture_IdAndActivityDate(
                        enrollmentId,
                        lectureId,
                        today
                )
                .orElseGet(() -> {
                    DailyLearningActivity newActivity =
                            new DailyLearningActivity();

                    newActivity.setEnrollment(enrollment);
                    newActivity.setLecture(lecture);
                    newActivity.setActivityDate(today);
                    newActivity.setWatchedSeconds(0);

                    return newActivity;
                });

        // Accumulate watched time
        activity.setWatchedSeconds(
                activity.getWatchedSeconds() + watchedSeconds
        );

        activityRepository.save(activity);
    }
}
