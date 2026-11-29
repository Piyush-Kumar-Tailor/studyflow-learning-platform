
import {
  Component,
  OnInit,
  inject,
  signal
} from '@angular/core';

import { CourseReviewService } from '../../../../core/services/course-review.service';

import {
  CourseReview,
  CourseRatingSummary
} from '../../../../core/models/review.models';

import { ActivatedRoute, RouterLink } from '@angular/router';

import { CourseCatalogService } from '../../../../core/services/course-catalog.service';
import { CurriculumService } from '../../../../core/services/curriculum.service';

import { CourseResponse } from '../../../../core/models/course.models';
import { LectureResponse } from '../../../../core/models/curriculum.models';
import { EnrollmentProgressService } from '../../../../core/services/enrollment-progress.service';
import { EnrollmentResponse } from '../../../../core/models/enrollment.models';
import { QuizService } from '../../../../core/services/quiz.service';
import { Quiz } from '../../../../core/models/quiz.models';

interface CourseDetail {
  id: number;
  slug: string;
  title: string;
  category: string;
  level: string;
  duration: string;
  lessons: number;
  rating: number;
  students: number;
  instructor: string;
  icon: string;
  description: string;
  outcomes: string[];
  language: string;
  thumbnailUrl: string | null;
}

interface Lecture {
  id: number;
  title: string;
  duration: string;
  type: 'video';
  completed: boolean;
}

interface CourseModule {
  id: number;
  title: string;
  description: string;
  lectures: Lecture[];
}

@Component({
  selector: 'app-course-details',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './course-details.html'
})
export class CourseDetails implements OnInit {

  private readonly route = inject(ActivatedRoute);
  private readonly courseService = inject(CourseCatalogService);
  private readonly curriculumService = inject(CurriculumService);
  private readonly enrollmentService = inject(EnrollmentProgressService);
  private readonly reviewService = inject(CourseReviewService);
  private readonly quizService = inject(QuizService);

  readonly enrollment = signal<EnrollmentResponse | null>(null);
  readonly isEnrolling = signal(false);
  readonly enrollmentError = signal('');
  readonly enrollmentSuccess = signal('');
  // Course Quizzes
  readonly quizzes = signal<Quiz[]>([]);
  readonly quizzesLoading = signal(false);
  readonly quizzesError = signal('');

  readonly course = signal<CourseDetail | null>(null);
  readonly modules = signal<CourseModule[]>([]);

  readonly expandedModule = signal<number | null>(null);

  readonly loading = signal(true);
  readonly errorMessage = signal('');

  // Course Reviews
  readonly ratingSummary = signal<CourseRatingSummary | null>(null);

  readonly reviews = signal<CourseReview[]>([]);

  readonly myReview = signal<CourseReview | null>(null);

  readonly reviewsLoading = signal(false);

  readonly reviewError = signal('');

  readonly reviewPage = signal(0);

  readonly totalReviewPages = signal(0);

  readonly totalReviews = signal(0);

  readonly selectedRating = signal(0);

  readonly reviewText = signal('');

  readonly isSubmittingReview = signal(false);

  readonly isEditingReview = signal(false);

  readonly reviewActionError = signal('');

  readonly reviewActionSuccess = signal('');

  ngOnInit(): void {
    const slug = this.route.snapshot.paramMap.get('courseId');

    if (!slug) {
      this.loading.set(false);
      this.errorMessage.set('Invalid course address.');
      return;
    }

    this.loadCourse(slug);
  }

  private loadCourse(slug: string): void {

    this.loading.set(true);
    this.errorMessage.set('');

    this.courseService.getCourseBySlug(slug).subscribe({

      next: (response) => {
        this.course.set(this.mapCourse(response));

        this.loadEnrollmentStatus(response.id);
        this.loadCurriculum(response.id);
        this.loadCourseReviews(response.id);
        this.loadCourseQuizzes(response.id);
      },

      error: (error) => {

        console.error('Course details loading failed:', error);

        this.errorMessage.set(
          error.error?.message ||
          'Unable to load course details.'
        );

        this.loading.set(false);
      }

    });
  }

  setRating(rating: number): void {
    if (rating >= 1 && rating <= 5) {
      this.selectedRating.set(rating);
    }
  }

  submitReview(): void {
    const course = this.course();

    if (!course || this.isSubmittingReview()) {
      return;
    }

    if (this.selectedRating() < 1 || this.selectedRating() > 5) {
      this.reviewActionError.set('Please select a rating between 1 and 5.');
      return;
    }

    const request = {
      rating: this.selectedRating(),
      reviewText: this.reviewText().trim() || null
    };

    this.isSubmittingReview.set(true);
    this.reviewActionError.set('');
    this.reviewActionSuccess.set('');

    const existingReview = this.myReview();

    const operation = existingReview
      ? this.reviewService.updateReview(existingReview.id, request)
      : this.reviewService.createReview(course.id, request);

    operation.subscribe({
      next: (response) => {
        this.myReview.set(response);

        this.selectedRating.set(response.rating);
        this.reviewText.set(response.reviewText ?? '');

        this.isEditingReview.set(false);
        this.isSubmittingReview.set(false);

        this.reviewActionSuccess.set(
          existingReview
            ? 'Your review has been updated successfully.'
            : 'Your review has been submitted successfully.'
        );

        this.refreshReviewData(course.id);
      },

      error: (error) => {
        console.error('Review submission failed:', error);

        this.reviewActionError.set(
          error.error?.message || 'Unable to save your review. Please try again.'
        );

        this.isSubmittingReview.set(false);
      }
    });
  }

  editReview(): void {
    const review = this.myReview();

    if (!review) {
      return;
    }

    this.selectedRating.set(review.rating);
    this.reviewText.set(review.reviewText ?? '');

    this.isEditingReview.set(true);
    this.reviewActionError.set('');
    this.reviewActionSuccess.set('');
  }

  cancelReviewEdit(): void {
    const review = this.myReview();

    this.selectedRating.set(review?.rating ?? 0);
    this.reviewText.set(review?.reviewText ?? '');

    this.isEditingReview.set(false);
    this.reviewActionError.set('');
  }

  deleteReview(): void {
    const review = this.myReview();
    const course = this.course();

    if (!review || !course || this.isSubmittingReview()) {
      return;
    }

    this.isSubmittingReview.set(true);
    this.reviewActionError.set('');
    this.reviewActionSuccess.set('');

    this.reviewService.deleteReview(review.id).subscribe({
      next: () => {
        this.myReview.set(null);
        this.selectedRating.set(0);
        this.reviewText.set('');
        this.isEditingReview.set(false);

        this.isSubmittingReview.set(false);

        this.reviewActionSuccess.set('Your review has been deleted.');

        this.refreshReviewData(course.id);
      },

      error: (error) => {
        console.error('Review deletion failed:', error);

        this.reviewActionError.set(
          error.error?.message || 'Unable to delete your review.'
        );

        this.isSubmittingReview.set(false);
      }
    });
  }

  private refreshReviewData(courseId: number): void {
    this.reviewService.getRatingSummary(courseId).subscribe({
      next: (summary) => {
        this.ratingSummary.set(summary);
        this.totalReviews.set(summary.totalReviews);
      },
      error: (error) => {
        console.error('Rating refresh failed:', error);
      }
    });

    this.loadReviewsPage(courseId, this.reviewPage());
  }

  previousReviewPage(): void {
    const courseId = this.course()?.id;
    const page = this.reviewPage();

    if (courseId && page > 0) {
      this.loadReviewsPage(courseId, page - 1);
    }
  }

  nextReviewPage(): void {
    const courseId = this.course()?.id;
    const page = this.reviewPage();

    if (courseId && page + 1 < this.totalReviewPages()) {
      this.loadReviewsPage(courseId, page + 1);
    }
  }

  private loadCourseQuizzes(courseId: number): void {
    this.quizzesLoading.set(true);
    this.quizzesError.set('');

    this.quizService.getPublishedQuizzes(courseId, 0, 50).subscribe({
      next: (response) => {
        this.quizzes.set(response.content);
        this.quizzesLoading.set(false);
      },
      error: (error) => {
        console.error('Course quizzes loading failed:', error);

        this.quizzesError.set(
          'Unable to load quizzes. Please try again.'
        );

        this.quizzesLoading.set(false);
      }
    });
  }

  private loadEnrollmentStatus(courseId: number): void {
    this.enrollmentService.getMyEnrollments().subscribe({
      next: (enrollments) => {
        const existingEnrollment = enrollments.find(
          enrollment => enrollment.courseId === courseId
        );

        this.enrollment.set(existingEnrollment ?? null);
      },
      error: (error) => {
        console.error('Enrollment status loading failed:', error);
      }
    });
  }

  private loadCourseReviews(courseId: number): void {

    this.reviewsLoading.set(true);
    this.reviewError.set('');
    console.log(courseId)


    // Load course rating summary.
    this.reviewService.getRatingSummary(courseId).subscribe({
      next: (summary) => {
        this.ratingSummary.set(summary);
        this.totalReviews.set(summary.totalReviews);
      },
      error: (error) => {
        console.error('Rating summary loading failed:', error);
      }
    });

    // Load paginated course reviews.
    this.loadReviewsPage(courseId, 0);

    // Find the current user's review.
    this.reviewService.getMyCourseReview(courseId).subscribe({
      next: review => {
        this.myReview.set(review);
        this.selectedRating.set(review.rating);
        this.reviewText.set(review.reviewText ?? '');
      },
      error: error => {
        if (error.status === 404) {
          // The student has not reviewed this course yet.
          this.myReview.set(null);
          this.selectedRating.set(0);
          this.reviewText.set('');
        } else {
          console.error('My course review loading failed:', error);
        }
      }
    });
  }

  loadReviewsPage(courseId: number, page: number): void {

    this.reviewsLoading.set(true);
    this.reviewPage.set(page);

    this.reviewService.getCourseReviews(courseId, page, 10).subscribe({

      next: (response) => {
        this.reviews.set(response.content);
        this.totalReviewPages.set(response.totalPages);
        this.totalReviews.set(response.totalElements);
        this.reviewsLoading.set(false);
      },

      error: (error) => {
        console.error('Course reviews loading failed:', error);

        this.reviewError.set(
          'Unable to load course reviews. Please try again.'
        );

        this.reviewsLoading.set(false);
      }

    });
  }

  enrollInCourse(): void {
    const course = this.course();

    if (!course || this.isEnrolling() || this.enrollment()) {
      return;
    }

    this.isEnrolling.set(true);
    this.enrollmentError.set('');
    this.enrollmentSuccess.set('');

    this.enrollmentService.enrollInCourse(course.id).subscribe({
      next: (response) => {
        this.enrollment.set(response);
        this.enrollmentSuccess.set('You have successfully enrolled in this course!');
        this.isEnrolling.set(false);
      },
      error: (error) => {
        console.error('Course enrollment failed:', error);

        this.enrollmentError.set(
          error.error?.message || 'Unable to enroll in this course. Please try again.'
        );

        this.isEnrolling.set(false);
      }
    });
  }

  private loadCurriculum(courseId: number): void {

    this.curriculumService.getCourseCurriculum(courseId).subscribe({

      next: (response) => {

        const mappedModules: CourseModule[] =
          response.modules.map(module => ({
            id: module.id,
            title: module.title,
            description: module.description || '',
            lectures: module.lectures.map(
              lecture => this.mapLecture(lecture)
            )
          }));

        this.modules.set(mappedModules);

        this.expandedModule.set(
          mappedModules.length > 0 ? mappedModules[0].id : null
        );

        const totalLessons = mappedModules.reduce(
          (total, module) => total + module.lectures.length,
          0
        );

        this.course.update(course =>
          course ? { ...course, lessons: totalLessons } : null
        );

        this.loading.set(false);

        console.log('Course curriculum loaded:', response);
      },

      error: (error) => {

        console.error('Curriculum loading failed:', error);

        this.errorMessage.set(
          'Course details loaded, but the curriculum could not be loaded.'
        );

        this.loading.set(false);
      }

    });
  }

  private mapCourse(course: CourseResponse): CourseDetail {

    return {
      id: course.id,
      slug: course.slug,
      title: course.title,
      category: course.examName || 'General',
      level: this.normalizeDifficulty(course.difficulty),
      duration: 'Not specified',
      lessons: 0,
      rating: 0,
      students: 0,
      instructor: course.instructorName || 'StudyFlow Faculty',
      icon: this.getCourseIcon(course.title),
      description: course.description || 'Explore this course and start learning.',
      outcomes: [],
      language: course.language || 'Not specified',
      thumbnailUrl: course.thumbnailUrl
    };
  }

  private mapLecture(lecture: LectureResponse): Lecture {

    return {
      id: lecture.id,
      title: lecture.title,
      duration: this.formatDuration(lecture.durationSeconds),
      type: 'video',
      completed: false
    };
  }

  private normalizeDifficulty(value: string | null): string {

    if (!value) return 'Not specified';

    return value.charAt(0).toUpperCase() +
      value.slice(1).toLowerCase();
  }

  private getCourseIcon(title: string): string {

    const value = title.toLowerCase();

    if (value.includes('java')) return '☕';
    if (value.includes('python')) return '🐍';
    if (value.includes('database') || value.includes('sql')) return '🗄️';
    if (value.includes('network')) return '🌐';
    if (value.includes('algorithm')) return '🧠';
    if (value.includes('operating system')) return '💻';

    return '📚';
  }

  private formatDuration(seconds: number | null): string {

    if (seconds === null || seconds <= 0) {
      return 'Duration unavailable';
    }

    const minutes = Math.floor(seconds / 60);

    if (minutes < 60) {
      return `${minutes} min`;
    }

    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    return remainingMinutes > 0
      ? `${hours} hr ${remainingMinutes} min`
      : `${hours} hr`;
  }

  toggleModule(moduleId: number): void {

    this.expandedModule.update(current =>
      current === moduleId ? null : moduleId
    );
  }

  retryLoading(): void {

    const slug = this.route.snapshot.paramMap.get('courseId');

    if (slug) {
      this.loadCourse(slug);
    }
  }
}
