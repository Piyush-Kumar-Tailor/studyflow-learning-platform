
export interface CourseReview {
  id: number;
  courseId: number;
  courseTitle: string;
  userId: number;
  reviewerName: string | null;
  rating: number;
  reviewText: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CourseRatingSummary {
  courseId: number;
  totalReviews: number;
  averageRating: number;
}

export interface CreateCourseReviewRequest {
  rating: number;
  reviewText: string | null;
}

export interface UpdateCourseReviewRequest {
  rating: number;
  reviewText: string | null;
}

// Spring Boot Page response
export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
  empty: boolean;
  numberOfElements: number;
}
