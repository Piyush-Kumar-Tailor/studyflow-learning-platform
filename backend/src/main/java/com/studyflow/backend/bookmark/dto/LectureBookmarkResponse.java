
package com.studyflow.backend.bookmark.dto;

import java.time.LocalDateTime;

public record LectureBookmarkResponse(
        Long id,
        Long lectureId,
        String lectureTitle,
        Long courseId,
        String courseTitle,
        String moduleTitle,
        String youtubeVideoId,
        Integer durationSeconds,
        LocalDateTime createdAt
) {}
