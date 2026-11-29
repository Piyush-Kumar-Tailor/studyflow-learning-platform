import {
  Component,
  OnInit,
  inject,
  signal,
  computed
} from '@angular/core';


import { StudentQuizAnalytics } from '../../../core/models/student-quiz-analytics.model';


import { CommonModule, DatePipe } from '@angular/common';

import { StudentDashboardService } from '../../../core/services/student-dashboard.service';

import { StudentLearningAnalytics } from '../../../core/models/student-quiz-analytics.model';

@Component({
  selector: 'app-student-analytics',
  standalone: true,
  imports: [CommonModule, DatePipe],
  templateUrl: './student-analytics.html',
  styleUrl: './student-analytics.css'
})
export class StudentAnalytics implements OnInit {

  private readonly dashboardService = inject(StudentDashboardService);

  readonly Math = Math;

  quizAnalytics = signal<StudentQuizAnalytics | null>(null);

  quizLoading = signal<boolean>(false);

  quizError = signal<string | null>(null);

  analytics = signal<StudentLearningAnalytics | null>(null);

  

  activityHeatmap = computed(() => {
    const data = this.analytics();

    if (!data) return [];

    const activityMap = new Map(
      data.dailyActivity.map(day => [
        day.date,
        day.watchedSeconds
      ])
    );

    const maxSeconds = Math.max(
      1,
      ...data.dailyActivity.map(day => day.watchedSeconds)
    );

    const today = new Date();
    const days = [];

    for (let i = 29; i >= 0; i--) {
      const date = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate() - i
      );

      const dateKey = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0')
      ].join('-');

      const watchedSeconds = activityMap.get(dateKey) ?? 0;

      let intensity = 0;

      if (watchedSeconds > 0) {
        const ratio = watchedSeconds / maxSeconds;

        if (ratio <= 0.25) intensity = 1;
        else if (ratio <= 0.50) intensity = 2;
        else if (ratio <= 0.75) intensity = 3;
        else intensity = 4;
      }

      days.push({
        date: dateKey,
        watchedSeconds,
        watchedMinutes: Math.floor(watchedSeconds / 60),
        intensity
      });
    }

    return days;
  });

  dailyActivityMaxSeconds = computed(() => {
    const data = this.analytics();

    if (!data || data.dailyActivity.length === 0) {
      return 1;
    }

    return Math.max(
      1,
      ...data.dailyActivity.map(day => day.watchedSeconds)
    );
  });

  loading = signal<boolean>(true);

  error = signal<string | null>(null);

  ngOnInit(): void {
    this.loadAnalytics();
    this.loadQuizAnalytics();
  }

  loadQuizAnalytics(): void {
    this.quizLoading.set(true);
    this.quizError.set(null);

    this.dashboardService.getQuizAnalytics().subscribe({
      next: (response) => {
        this.quizAnalytics.set(response);
        this.quizLoading.set(false);
      },
      error: (err) => {
        console.error('Failed to load quiz analytics:', err);

        this.quizError.set('Unable to load quiz analytics.');
        this.quizLoading.set(false);
      }
    });
  }

  loadAnalytics(): void {
    this.loading.set(true);
    this.error.set(null);

    this.dashboardService.getLearningAnalytics().subscribe({
      next: (response) => {
        this.analytics.set(response);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Failed to load learning analytics:', err);

        this.error.set(
          'Unable to load your learning analytics. Please try again.'
        );

        this.loading.set(false);
      }
    });
  }
}