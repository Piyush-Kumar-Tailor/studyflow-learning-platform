package com.studyflow.backend.quiz.dto;

public record RevisionQuestionResponse(
        Long attemptId,
        Long quizId,
        String quizTitle,
        Long courseId,
        String courseTitle,
        Long lectureId,
        Long questionId,
        String questionText,
        String selectedOptionText,
        String correctOptionText,
        boolean answeredCorrectly,
        boolean unanswered
) {
}