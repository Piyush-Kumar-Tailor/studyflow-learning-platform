
import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import {
  CourseReview,
  CourseRatingSummary,
  CreateCourseReviewRequest,
  UpdateCourseReviewRequest,
  PageResponse
} from '../models/review.models';

@Injectable({
  providedIn: 'root'
})
export class CourseReviewService {

  private readonly http = inject(HttpClient);

  private readonly apiUrl = 'http://localhost:8080/api/v1';

  // Submit a new course review.
  createReview(
    courseId: number,
    request: CreateCourseReviewRequest
  ): Observable<CourseReview> {
    return this.http.post<CourseReview>(
      `${this.apiUrl}/courses/${courseId}/reviews`,
      request
    );
  }

  // Get paginated reviews for a course.
  getCourseReviews(
    courseId: number,
    page: number = 0,
    size: number = 10
  ): Observable<PageResponse<CourseReview>> {

    const params = new HttpParams()
      .set('page', page)
      .set('size', size);

    return this.http.get<PageResponse<CourseReview>>(
      `${this.apiUrl}/courses/${courseId}/reviews`,
      { params }
    );
  }

  // Get average rating and total reviews.
  getRatingSummary(
    courseId: number
  ): Observable<CourseRatingSummary> {
    return this.http.get<CourseRatingSummary>(
      `${this.apiUrl}/courses/${courseId}/reviews/summary`
    );
  }

  // Get reviews submitted by the current user.
  getMyReviews(
    page: number = 0,
    size: number = 10
  ): Observable<PageResponse<CourseReview>> {

    const params = new HttpParams()
      .set('page', page)
      .set('size', size);

    return this.http.get<PageResponse<CourseReview>>(
      `${this.apiUrl}/me/reviews`,
      { params }
    );
  }

  // Update the current user's review.
  updateReview(
    reviewId: number,
    request: UpdateCourseReviewRequest
  ): Observable<CourseReview> {
    return this.http.put<CourseReview>(
      `${this.apiUrl}/me/reviews/${reviewId}`,
      request
    );
  }

  // Delete the current user's review.
  deleteReview(reviewId: number): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/me/reviews/${reviewId}`
    );
  }

  getMyCourseReview(courseId: number): Observable<CourseReview> {
  return this.http.get<CourseReview>(
    `${this.apiUrl}/courses/${courseId}/reviews/me`
  );
}
}
