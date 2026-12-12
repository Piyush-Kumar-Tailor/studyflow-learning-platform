
import {
  Component,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink, Router } from '@angular/router';
import { LectureNote } from '../../../core/models/lecture-note.model';
import { DatePipe } from '@angular/common';

import { CurriculumService } from '../../../core/services/curriculum.service';
import { LectureResponse } from '../../../core/models/curriculum.models';
import { DomSanitizer } from '@angular/platform-browser';
import { EnrollmentProgressService } from '../../../core/services/enrollment-progress.service';
import {
  EnrollmentResponse,
  LectureProgressResponse,
  CourseProgressResponse
} from '../../../core/models/enrollment.models';
import {
  ElementRef,
  OnDestroy,
  ViewChild
} from '@angular/core';
import { LectureNoteService } from '../../../core/services/lecture-note.service';

interface YouTubePlayer {
  getCurrentTime(): number;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  loadVideoById(videoId: string, startSeconds?: number): void;
  destroy(): void;
}

interface YouTubePlayerEvent {
  target: YouTubePlayer;
  data: number;
}

interface YouTubePlayerApi {
  Player: new (
    element: HTMLIFrameElement,
    options: {
      events: {
        onReady: (event: YouTubePlayerEvent) => void;
        onStateChange: (event: YouTubePlayerEvent) => void;
      };
    }
  ) => YouTubePlayer;

  PlayerState: {
    PLAYING: number;
    PAUSED: number;
    ENDED: number;
  };
}

declare global {
  interface Window {
    YT?: YouTubePlayerApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}


interface Lecture {
  id: number;
  title: string;
  duration: string;
  durationSeconds: number | null;
  lastPositionSeconds: number;
  type: 'video';
  completed: boolean;
  youtubeVideoId: string | null;
  description: string | null;
}

interface CourseModule {
  id: number;
  title: string;
  description: string | null;
  lectures: Lecture[];
}

@Component({
  selector: 'app-learning-workspace',
  standalone: true,
  imports: [FormsModule, RouterLink, DatePipe],
  templateUrl: './learning-workspace.html',
  styleUrl: './learning-workspace.css'
})

export class LearningWorkspace implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly curriculumService = inject(CurriculumService);

  private readonly router = inject(Router);

  // All courses the current student has enrolled in.
  readonly enrolledCourses = signal<EnrollmentResponse[]>([]);

  // Special states for the empty workspace and invalid course selection.
  readonly hasNoEnrollments = signal(false);
  readonly courseNotEnrolled = signal(false);
  readonly showCourseLibrary = signal(false);
  lectureNotes = signal<LectureNote[]>([]);

  courseTitle = 'Loading course...';

  @ViewChild('youtubeFrame')
  private youtubeFrame?: ElementRef<HTMLIFrameElement>;

  private currentPlayerVideoId: string | null = null;

  private youtubePlayer: YouTubePlayer | null = null;

  private progressTimer: ReturnType<typeof setInterval> | null = null;

  private isSavingPosition = false;




  // Learning activity tracking
  private lastObservedPlaybackPosition: number | null = null;

  private lastPlaybackSampleAt: number | null = null;

  private isPlaybackTrackingActive = false;

  private isRecordingLearningActivity = false;


  private youtubeApiPromise: Promise<void> | null = null;

  readonly courseProgress = signal<CourseProgressResponse | null>(null);

  readonly backendProgressPercentage = computed(
    () => this.courseProgress()?.progressPercentage ?? 0
  );

  readonly backendCompletedLectures = computed(
    () => this.courseProgress()?.completedLectures ?? 0
  );

  readonly backendTotalLectures = computed(
    () => this.courseProgress()?.totalLectures ?? 0
  );

  private readonly progressService = inject(EnrollmentProgressService);
  private readonly lectureNoteService = inject(LectureNoteService);

  readonly enrollmentId = signal<number | null>(null);
  readonly enrollmentStatus = signal<string | null>(null);

  readonly isSavingProgress = signal(false);
  readonly progressError = signal('');
  readonly progressSuccess = signal('');

  readonly modules = signal<CourseModule[]>([]);

  readonly selectedLectureId = signal(0);
  readonly expandedModuleId = signal<number | null>(null);

  readonly notes = signal('');
  readonly savedNotes = signal<string[]>([]);
  readonly bookmarkedLectureIds = signal<number[]>([]);

  readonly loading = signal(true);
  readonly errorMessage = signal('');

  private courseId = 0;
  noteTitle = signal('');

  readonly allLectures = computed(() =>
    this.modules().flatMap(module => module.lectures)
  );

  readonly selectedLecture = computed(() =>
    this.allLectures().find(
      lecture => lecture.id === this.selectedLectureId()
    ) ?? null
  );

  readonly completedCount = computed(() =>
    this.allLectures().filter(lecture => lecture.completed).length
  );

  readonly totalLectures = computed(() =>
    this.allLectures().length
  );

  readonly progress = computed(() => {
    const total = this.totalLectures();

    return total === 0
      ? 0
      : Math.round((this.completedCount() / total) * 100);
  });

  readonly isBookmarked = computed(() =>
    this.bookmarkedLectureIds().includes(this.selectedLectureId())
  );

  private readonly sanitizer = inject(DomSanitizer);
  readonly videoEmbedUrl = computed(() => {
    const videoId = this.selectedLecture()?.youtubeVideoId;

    if (!videoId) {
      return null;
    }

    return this.sanitizer.bypassSecurityTrustResourceUrl(
      `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?rel=0&enablejsapi=1&playsinline=1`
    );
  });


  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const rawCourseId = params.get('courseId');
      const courseId = rawCourseId === null ? null : Number(rawCourseId);

      // Stop tracking the previous lecture before changing routes.
      this.stopProgressTracking();

      // Reset previous course and library state.
      this.courseId = courseId ?? 0;
      this.modules.set([]);
      this.enrolledCourses.set([]);
      this.courseProgress.set(null);
      this.enrollmentId.set(null);
      this.enrollmentStatus.set(null);
      this.selectedLectureId.set(0);
      this.expandedModuleId.set(null);

      this.hasNoEnrollments.set(false);
      this.courseNotEnrolled.set(false);
      this.showCourseLibrary.set(false);

      this.errorMessage.set('');
      this.progressError.set('');
      this.progressSuccess.set('');
      this.loading.set(true);

      // No course ID means the student opened the Learning Space library.
      if (rawCourseId === null) {
        this.showCourseLibrary.set(true);
        this.loadEnrollmentAndProgress();
        return;
      }

      // Validate an explicitly supplied course ID.
      if (
        courseId === null ||
        !Number.isInteger(courseId) ||
        courseId <= 0
      ) {
        this.errorMessage.set('Invalid course ID.');
        this.loading.set(false);
        return;
      }

      // Verify enrollment before loading the curriculum.
      this.loadEnrollmentAndProgress();
    });

    this.route.queryParamMap.subscribe(params => {
      const lectureId = Number(params.get('lectureId'));

      if (lectureId > 0 && this.allLectures().length > 0) {
        this.selectLectureFromRoute(lectureId);
        console.log("This is from the ngOnInit into the learnign-workspace.ts =========>")
        console.log(lectureId);
      }
    });
  }


  toggleLectureCompletion(): void {
    const lecture = this.selectedLecture();
    const enrollmentId = this.enrollmentId();

    if (!lecture || !enrollmentId || this.isSavingProgress()) {
      return;
    }

    if (this.enrollmentStatus() !== 'IN_PROGRESS') {
      this.progressError.set(
        'Your enrollment is not active for progress updates.'
      );
      return;
    }

    const completed = !lecture.completed;

    this.isSavingProgress.set(true);
    this.progressError.set('');
    this.progressSuccess.set('');

    this.progressService.updateLectureProgress(
      enrollmentId,
      lecture.id,
      {
        lastPositionSeconds: lecture.lastPositionSeconds ?? 0,
        completed
      }
    ).subscribe({
      next: response => {
        this.modules.update(modules =>
          modules.map(module => ({
            ...module,
            lectures: module.lectures.map(item =>
              item.id === lecture.id
                ? {
                  ...item,
                  completed: response.status === 'COMPLETED',
                  lastPositionSeconds: response.lastPositionSeconds
                }
                : item
            )
          }))
        );

        this.progressSuccess.set(
          completed
            ? 'Lecture marked as completed.'
            : 'Lecture marked as incomplete.'
        );

        this.isSavingProgress.set(false);
        this.loadCourseProgress(enrollmentId);
      },
      error: error => {
        this.progressError.set(
          error.error?.message || 'Unable to update lecture progress.'
        );
        this.isSavingProgress.set(false);
      }
    });
  }

  getLessonNumber(lectureId: number): number {
    return this.allLectures().findIndex(
      lecture => lecture.id === lectureId
    ) + 1;
  }

  getCompletedInModule(module: CourseModule): number {
    return module.lectures.filter(lecture => lecture.completed).length;
  }

  getSelectedLessonNumber(): number {
    return this.getLessonNumber(this.selectedLectureId());
  }


  initializeYoutubePlayer(): void {
    const lecture = this.selectedLecture();
    const iframe = this.youtubeFrame?.nativeElement;

    if (!iframe || !lecture?.youtubeVideoId) {
      return;
    }

    const videoId = lecture.youtubeVideoId;
    const startPosition = Math.max(0, lecture.lastPositionSeconds ?? 0);

    this.loadYoutubeApi()
      .then(() => {
        if (!window.YT || iframe !== this.youtubeFrame?.nativeElement) {
          return;
        }

        // Player already exists: load the newly selected lecture.
        if (this.youtubePlayer) {
          if (this.currentPlayerVideoId !== videoId) {
            this.stopProgressTracking();

            this.youtubePlayer.loadVideoById(
              videoId,
              startPosition
            );

            this.currentPlayerVideoId = videoId;
          }

          return;
        }

        // Create the YouTube player for the first lecture.
        this.currentPlayerVideoId = videoId;

        this.youtubePlayer = new window.YT.Player(iframe, {
          events: {
            onReady: (event) => {
              // Explicitly restore the saved position, or start at zero.
              event.target.seekTo(startPosition, true);
            },
            onStateChange: (event) => {
              this.handleYoutubeStateChange(event);
            }
          }
        });
      })
      .catch(error => {
        console.error('YouTube player initialization failed:', error);
      });
  }


  private trackLearningTime(): void {
    if (!this.isPlaybackTrackingActive) return;

    const player = this.youtubePlayer;
    const lecture = this.selectedLecture();
    const enrollmentId = this.enrollmentId();

    if (!player || !lecture || !enrollmentId) return;

    const currentPosition = player.getCurrentTime();
    const currentTime = Date.now();

    if (!Number.isFinite(currentPosition)) return;

    // Reset the baseline when the tab is hidden.
    if (document.visibilityState !== 'visible') {
      this.lastObservedPlaybackPosition = currentPosition;
      this.lastPlaybackSampleAt = currentTime;
      return;
    }

    if (
      this.lastObservedPlaybackPosition === null ||
      this.lastPlaybackSampleAt === null
    ) {
      this.lastObservedPlaybackPosition = currentPosition;
      this.lastPlaybackSampleAt = currentTime;
      return;
    }

    const elapsedSeconds =
      (currentTime - this.lastPlaybackSampleAt) / 1000;

    const videoPositionChange =
      currentPosition - this.lastObservedPlaybackPosition;

    // Always move the baseline forward.
    this.lastObservedPlaybackPosition = currentPosition;
    this.lastPlaybackSampleAt = currentTime;

    // Ignore unusually long intervals, backward seeks and large forward seeks.
    if (
      elapsedSeconds < 1 ||
      elapsedSeconds > 25 ||
      videoPositionChange <= 0 ||
      videoPositionChange > elapsedSeconds * 2.5 + 2
    ) {
      return;
    }

    const watchedSeconds = Math.floor(elapsedSeconds);

    if (watchedSeconds <= 0) return;

    // Keep activity associated with the correct lecture.
    const existingActivity = this.pendingLearningActivities.find(
      activity =>
        activity.enrollmentId === enrollmentId &&
        activity.lectureId === lecture.id
    );

    if (existingActivity) {
      existingActivity.watchedSeconds += watchedSeconds;
    } else {
      this.pendingLearningActivities.push({
        enrollmentId,
        lectureId: lecture.id,
        watchedSeconds
      });
    }

    this.flushLearningActivity();
  }


  private flushLearningActivity(): void {
    if (
      this.isRecordingLearningActivity ||
      this.pendingLearningActivities.length === 0
    ) {
      return;
    }

    const activity = this.pendingLearningActivities[0];

    // Backend accepts a maximum of 30 seconds per request.
    const secondsToSend = Math.min(activity.watchedSeconds, 30);

    this.isRecordingLearningActivity = true;

    this.progressService.recordLearningActivity(
      activity.enrollmentId,
      activity.lectureId,
      { watchedSeconds: secondsToSend }
    ).subscribe({
      next: () => {
        activity.watchedSeconds -= secondsToSend;

        if (activity.watchedSeconds <= 0) {
          this.pendingLearningActivities.shift();
        }

        this.isRecordingLearningActivity = false;

        // Send any remaining queued activity.
        this.flushLearningActivity();
      },
      error: error => {
        console.error('Failed to record learning activity:', error);
        this.isRecordingLearningActivity = false;
        // Keep the activity queued so a later tracking interval can retry.
      }
    });
  }


  switchCourse(courseId: number): void {
    const selectedCourseId = Number(courseId);

    // Validate the selected course ID.
    if (!Number.isInteger(selectedCourseId) || selectedCourseId <= 0) {
      console.error('Invalid course ID:', courseId);
      this.errorMessage.set('Unable to open this course. Invalid course ID.');
      return;
    }
    console.log("This is the Testing purpose ==========>")
    console.log(selectedCourseId)



    // Verify that the course belongs to the current student.
    const enrollment = this.enrolledCourses().find(
      item => Number(item.courseId) === selectedCourseId
    );


    if (!enrollment) {
      console.error('Course enrollment not found:', selectedCourseId);
      this.errorMessage.set('You are not enrolled in this course.');
      return;
    }

    // Save playback only when switching from an already-open course.
    if (this.courseId > 0) {
      this.prepareLectureChange();
    }

    this.loading.set(true);
    this.errorMessage.set('');

    // Navigate to the selected course workspace.
    this.router.navigate(['/student/learning', selectedCourseId])
      .then(navigated => {
        console.log("This is the courseId that is neviagated to the learning space selected course id =====>>>>>>")
        console.log(selectedCourseId)
        if (!navigated) {
          this.loading.set(false);
          this.errorMessage.set('Unable to open the selected course.');
        }
      })
      .catch(error => {
        console.error('Course navigation failed:', error);
        this.loading.set(false);
        this.errorMessage.set('Something went wrong while opening the course.');
      });
  }


  loadCurriculum(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.progressError.set('');

    this.curriculumService.getCourseCurriculum(this.courseId).subscribe({
      next: (data) => {
        this.courseTitle = data.courseTitle;

        const mappedModules: CourseModule[] = data.modules.map(module => ({
          id: module.id,
          title: module.title,
          description: module.description,
          lectures: module.lectures.map(lecture => this.mapLecture(lecture))
        }));

        this.modules.set(mappedModules);

        // Load progress only after the correct course curriculum is available.
        const enrollmentId = this.enrollmentId();

        if (enrollmentId) {
          this.loadSavedLectureProgress(enrollmentId);
          this.loadCourseProgress(enrollmentId);
        } else {
          const firstLecture = this.allLectures()[0];

          if (firstLecture) {
            this.selectedLectureId.set(firstLecture.id);
            this.expandedModuleId.set(
              mappedModules.find(module =>
                module.lectures.some(lecture => lecture.id === firstLecture.id)
              )?.id ?? null
            );
          }
        }

        this.loading.set(false);

      },
      error: (error) => {
        console.error('Curriculum loading failed:', error);
        this.errorMessage.set(
          'Unable to load course curriculum. Please try again.'
        );
        this.loading.set(false);
      }
    });
  }

  private loadYoutubeApi(): Promise<void> {
    if (window.YT) {
      return Promise.resolve();
    }

    if (this.youtubeApiPromise) {
      return this.youtubeApiPromise;
    }

    this.youtubeApiPromise = new Promise<void>((resolve, reject) => {
      window.onYouTubeIframeAPIReady = () => resolve();

      const existingScript = document.querySelector(
        'script[src="https://www.youtube.com/iframe_api"]'
      );

      if (!existingScript) {
        const script = document.createElement('script');

        script.src = 'https://www.youtube.com/iframe_api';
        script.async = true;

        script.onerror = () => {
          this.youtubeApiPromise = null;
          reject(new Error('Unable to load YouTube Player API.'));
        };

        document.head.appendChild(script);
      }
    });

    return this.youtubeApiPromise;
  }

  private pendingLearningActivities: {
    enrollmentId: number;
    lectureId: number;
    watchedSeconds: number;
  }[] = [];

  private loadLectureNotes(lectureId: number): void {
    this.lectureNoteService.getNotesForLecture(lectureId).subscribe({
      next: (notes) => {
        this.lectureNotes.set(notes);
      },
      error: (error) => {
        console.error('Failed to load lecture notes:', error);
        this.lectureNotes.set([]);
      }
    });
  }


  private loadEnrollmentAndProgress(): void {
    this.progressService.getMyEnrollments().subscribe({
      next: (enrollments: EnrollmentResponse[]) => {
        this.enrolledCourses.set(enrollments);

        this.hasNoEnrollments.set(enrollments.length === 0);
        this.courseNotEnrolled.set(false);

        // No enrolled courses.
        if (enrollments.length === 0) {
          this.enrollmentId.set(null);
          this.enrollmentStatus.set(null);
          this.courseProgress.set(null);
          this.modules.set([]);
          this.courseTitle = 'Your learning journey starts here';
          this.loading.set(false);
          return;
        }


        // Student opened /student/learning without a course ID.
        // Show the enrolled-course library instead of loading a curriculum.
        if (this.courseId === 0) {
          this.showCourseLibrary.set(true);
          this.loading.set(false);
          return;
        }

        // Find the requested course in the student's enrollments.
        const enrollment = enrollments.find(
          item => Number(item.courseId) === this.courseId
        );

        if (!enrollment) {
          this.enrollmentId.set(null);
          this.enrollmentStatus.set(null);
          this.courseProgress.set(null);
          this.modules.set([]);
          this.courseNotEnrolled.set(true);
          this.courseTitle = 'Choose an enrolled course';
          this.loading.set(false);
          return;
        }

        // Enrollment verified. Now load its curriculum.
        this.enrollmentId.set(enrollment.id);
        this.enrollmentStatus.set(enrollment.status);

        this.showCourseLibrary.set(false);

        this.loadCurriculum();
      },

      error: error => {
        console.error('Failed to load enrollments:', error);

        this.enrolledCourses.set([]);
        this.modules.set([]);

        this.errorMessage.set(
          'Unable to verify your enrollment. Please try again.'
        );

        this.loading.set(false);
      }
    });
  }



  private handleYoutubeStateChange(event: YouTubePlayerEvent): void {
    const states = window.YT?.PlayerState;

    if (!states) {
      return;
    }

    if (event.data === states.PLAYING) {
      this.startProgressTracking();
    }

    if (
      event.data === states.PAUSED ||
      event.data === states.ENDED
    ) {
      // Capture the final playback interval before stopping.
      this.trackLearningTime();

      this.stopProgressTracking();
      this.savePlaybackPosition();
    }
  }

  private startProgressTracking(): void {

    this.flushLearningActivity();

    this.stopProgressTracking();

    const player = this.youtubePlayer;

    if (!player) {
      return;
    }

    this.isPlaybackTrackingActive = true;
    this.lastObservedPlaybackPosition = player.getCurrentTime();
    this.lastPlaybackSampleAt = Date.now();

    this.progressTimer = setInterval(() => {
      this.trackLearningTime();
      this.savePlaybackPosition();
    }, 15000);
  }

  private stopProgressTracking(): void {
    if (this.progressTimer !== null) {
      clearInterval(this.progressTimer);
      this.progressTimer = null;
    }

    this.isPlaybackTrackingActive = false;
    this.lastObservedPlaybackPosition = null;
    this.lastPlaybackSampleAt = null;
  }


  private savePlaybackPosition(): void {
    const lecture = this.selectedLecture();
    const enrollmentId = this.enrollmentId();
    const player = this.youtubePlayer;

    if (
      !lecture ||
      !player ||
      !enrollmentId ||
      lecture.completed ||
      this.enrollmentStatus() !== 'IN_PROGRESS' ||
      this.isSavingPosition
    ) {
      return;
    }

    const position = Math.floor(player.getCurrentTime());

    if (!Number.isFinite(position) || position <= 0) {
      return;
    }

    this.isSavingPosition = true;

    this.progressService.updateLectureProgress(
      enrollmentId,
      lecture.id,
      {
        lastPositionSeconds: position,
        completed: false
      }
    ).subscribe({
      next: (response) => {
        this.modules.update(modules =>
          modules.map(module => ({
            ...module,
            lectures: module.lectures.map(item =>
              item.id === lecture.id
                ? {
                  ...item,
                  lastPositionSeconds: response.lastPositionSeconds
                }
                : item
            )
          }))
        );

        this.isSavingPosition = false;
      },
      error: (error) => {
        console.error('Watch position could not be saved:', error);
        this.isSavingPosition = false;
      }
    });
  }

  private prepareLectureChange(): void {
    // Record the final watched interval before switching lectures.
    this.trackLearningTime();

    // Save the last YouTube playback position.
    this.savePlaybackPosition();

    // Stop tracking the previous lecture.
    this.stopProgressTracking();
  }

  private loadSavedLectureProgress(enrollmentId: number): void {
    this.progressService.getLectureProgress(enrollmentId).subscribe({
      next: (savedProgress: LectureProgressResponse[]) => {
        const progressMap = new Map(
          savedProgress.map(item => [item.lectureId, item])
        );

        this.modules.update(modules =>
          modules.map(module => ({
            ...module,
            lectures: module.lectures.map(lecture => {
              const saved = progressMap.get(lecture.id);

              return {
                ...lecture,
                completed: saved?.status === 'COMPLETED',
                lastPositionSeconds: saved?.lastPositionSeconds ?? 0
              };
            })
          }))
        );

        const allLectures = this.allLectures();

        // Give priority to a lecture explicitly requested in the URL.
        const requestedLectureId = Number(
          this.route.snapshot.queryParamMap.get('lectureId')
        );

        let targetLecture = allLectures.find(
          lecture => lecture.id === requestedLectureId
        );

        // Otherwise, restore the most recently watched unfinished lecture.
        if (!targetLecture) {
          const latestProgress = [...savedProgress]
            .filter(item =>
              item.lastPositionSeconds > 0 &&
              item.status !== 'COMPLETED'
            )
            .sort(
              (a, b) =>
                new Date(b.updatedAt).getTime() -
                new Date(a.updatedAt).getTime()
            )[0];

          if (latestProgress) {
            targetLecture = allLectures.find(
              lecture => lecture.id === latestProgress.lectureId
            );
          }
        }

        // If no saved lecture exists, choose the first unfinished lecture.
        if (!targetLecture) {
          targetLecture =
            allLectures.find(lecture => !lecture.completed) ??
            allLectures[0];
        }

        if (targetLecture) {
          const targetModule = this.modules().find(module =>
            module.lectures.some(
              lecture => lecture.id === targetLecture!.id
            )
          );

          this.selectedLectureId.set(targetLecture.id);
          this.expandedModuleId.set(targetModule?.id ?? null);
        }
      },

      error: error => {
        console.error('Lecture progress loading failed:', error);

        this.progressError.set(
          'Unable to load saved lecture progress.'
        );

        const firstLecture = this.allLectures()[0];

        if (firstLecture) {
          this.selectedLectureId.set(firstLecture.id);
        }
      }
    });
  }

  markAsCompleted(): void {
    const lecture = this.selectedLecture();
    const enrollment = this.enrollmentId();

    if (!lecture || !enrollment) {
      this.progressError.set(
        'You must be enrolled in this course to save lecture progress.'
      );
      return;
    }

    if (lecture.completed) {
      return;
    }

    if (this.enrollmentStatus() !== 'IN_PROGRESS') {
      this.progressError.set(
        'Your enrollment is not active for progress updates.'
      );
      return;
    }

    this.isSavingProgress.set(true);
    this.progressError.set('');
    this.progressSuccess.set('');

    this.progressService.updateLectureProgress(
      enrollment,
      lecture.id,
      {
        lastPositionSeconds: lecture.lastPositionSeconds ?? 0,
        completed: true
      }
    ).subscribe({
      next: (response) => {
        this.modules.update(modules =>
          modules.map(module => ({
            ...module,
            lectures: module.lectures.map(item =>
              item.id === lecture.id
                ? {
                  ...item,
                  completed: response.status === 'COMPLETED'
                }
                : item
            )
          }))
        );

        this.progressSuccess.set(
          'Lecture completed and progress saved!'
        );

        this.isSavingProgress.set(false);

        this.loadCourseProgress(enrollment);
      },

      error: (error) => {
        console.error('Progress update failed:', error);

        this.progressError.set(
          error.error?.message ||
          'Unable to save progress. Please try again.'
        );

        this.isSavingProgress.set(false);
      }
    });
  }

  private loadCourseProgress(enrollmentId: number): void {
    this.progressService.getCourseProgress(enrollmentId).subscribe({
      next: (response) => {
        this.courseProgress.set(response);
        this.enrollmentStatus.set(response.enrollmentStatus);
      },
      error: (error) => {
        console.error('Course progress loading failed:', error);
        this.progressError.set(
          'Unable to load overall course progress.'
        );
      }
    });
  }

  ngOnDestroy(): void {
    this.trackLearningTime()
    this.savePlaybackPosition();
    this.stopProgressTracking();

    this.youtubePlayer?.destroy();
    this.youtubePlayer = null;
  }



  private mapLecture(lecture: LectureResponse): Lecture {
    return {
      id: lecture.id,
      title: lecture.title,
      duration: this.formatDuration(lecture.durationSeconds),
      durationSeconds: lecture.durationSeconds,
      lastPositionSeconds: 0,
      type: 'video',
      completed: false,
      youtubeVideoId: lecture.youtubeVideoId,
      description: lecture.description
    };
  }

  private formatDuration(seconds: number | null): string {
    if (seconds === null || seconds <= 0) {
      return 'Duration unavailable';
    }

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    if (remainingSeconds === 0) {
      return `${minutes} min`;
    }

    return `${minutes} min ${remainingSeconds} sec`;
  }

  private selectLectureFromRoute(lectureId: number): void {
  this.prepareLectureChange();

  const module = this.modules().find(item =>
    item.lectures.some(lecture => lecture.id === lectureId)
  );

  if (!module) {
    return;
  }

  this.selectedLectureId.set(lectureId);
  this.expandedModuleId.set(module.id);
  this.notes.set('');
  this.noteTitle.set('');
  this.loadLectureNotes(lectureId);
}

  selectLecture(lectureId: number, moduleId: number): void {
  this.prepareLectureChange();
  this.selectedLectureId.set(lectureId);
  this.expandedModuleId.set(moduleId);
  this.notes.set('');
  this.noteTitle.set('');
  this.loadLectureNotes(lectureId);
}

  toggleModule(moduleId: number): void {
    this.expandedModuleId.update(current =>
      current === moduleId ? null : moduleId
    );
  }



  toggleBookmark(): void {
    const id = this.selectedLectureId();

    this.bookmarkedLectureIds.update(ids =>
      ids.includes(id)
        ? ids.filter(item => item !== id)
        : [...ids, id]
    );
  }

  saveNote(): void {
    const title = this.noteTitle().trim();
    const content = this.notes().trim();
    const lectureId = this.selectedLectureId();

    if (!title || !content || !lectureId) {
      return;
    }

    this.lectureNoteService.createNote(lectureId, {
      title,
      content
    }).subscribe({
      next: (savedNote) => {
        this.lectureNotes.update(current => [savedNote, ...current]);
        this.noteTitle.set('');
        this.notes.set('');
      },
      error: (error) => {
        console.error('Failed to save note:', error);
      }
    });
  }

  selectNextLecture(): void {
    const lectures = this.allLectures();

    const currentIndex = lectures.findIndex(
      lecture => lecture.id === this.selectedLectureId()
    );

    if (currentIndex < lectures.length - 1) {
      const nextLecture = lectures[currentIndex + 1];

      const module = this.modules().find(item =>
        item.lectures.some(lecture => lecture.id === nextLecture.id)
      );

      if (module) {
        this.selectLecture(nextLecture.id, module.id);
      }
    }
  }

  selectPreviousLecture(): void {
    const lectures = this.allLectures();

    const currentIndex = lectures.findIndex(
      lecture => lecture.id === this.selectedLectureId()
    );

    if (currentIndex > 0) {
      const previousLecture = lectures[currentIndex - 1];

      const module = this.modules().find(item =>
        item.lectures.some(lecture => lecture.id === previousLecture.id)
      );

      if (module) {
        this.selectLecture(previousLecture.id, module.id);
      }
    }
  }
}
