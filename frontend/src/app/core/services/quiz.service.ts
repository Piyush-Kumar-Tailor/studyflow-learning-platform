
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import {
  Quiz,
  QuizQuestion,
  StartQuizAttemptResponse,
  SubmitQuizRequest,
  QuizResultResponse,
  QuizAttemptSummary,
  RevisionQuestion
} from '../models/quiz.models';

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class QuizService {

  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api/v1';

  // Get published quizzes for a course
  getPublishedQuizzes(
    courseId: number,
    page = 0,
    size = 10
  ): Observable<PageResponse<Quiz>> {
    const params = new HttpParams()
      .set('courseId', courseId)
      .set('page', page)
      .set('size', size);

    return this.http.get<PageResponse<Quiz>>(
      `${this.apiUrl}/quizzes`,
      { params }
    );
  }

  // Get published quiz details
  getQuiz(quizId: number): Observable<Quiz> {
    return this.http.get<Quiz>(
      `${this.apiUrl}/quizzes/${quizId}`
    );
  }

  // Get published quiz questions
  getQuizQuestions(quizId: number): Observable<QuizQuestion[]> {
    return this.http.get<QuizQuestion[]>(
      `${this.apiUrl}/quizzes/${quizId}/questions`
    );
  }

  // Start a quiz attempt
  startAttempt(quizId: number): Observable<StartQuizAttemptResponse> {
    return this.http.post<StartQuizAttemptResponse>(
      `${this.apiUrl}/quiz-attempts/quizzes/${quizId}/start`,
      {}
    );
  }

  // Submit quiz answers
  submitAttempt(
    attemptId: number,
    request: SubmitQuizRequest
  ): Observable<QuizResultResponse> {
    return this.http.post<QuizResultResponse>(
      `${this.apiUrl}/quiz-attempts/${attemptId}/submit`,
      request
    );
  }

  // Get submitted quiz result
  getAttemptResult(attemptId: number): Observable<QuizResultResponse> {
    return this.http.get<QuizResultResponse>(
      `${this.apiUrl}/quiz-attempts/${attemptId}/result`
    );
  }

  // Get student's quiz attempt history
  getMyAttempts(
    page = 0,
    size = 10
  ): Observable<PageResponse<QuizAttemptSummary>> {
    const params = new HttpParams()
      .set('page', page)
      .set('size', size);

    return this.http.get<PageResponse<QuizAttemptSummary>>(
      `${this.apiUrl}/quiz-attempts/my`,
      { params }
    );
  }

  getMyRevisionQuestions(): Observable<RevisionQuestion[]> {
    return this.http.get<RevisionQuestion[]>(
      `${this.apiUrl}/quiz-attempts/my/revision-questions`
    );
  }
}
