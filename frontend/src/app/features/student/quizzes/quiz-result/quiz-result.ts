
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DatePipe, DecimalPipe } from '@angular/common';

import { QuizService } from '../../../../core/services/quiz.service';
import { QuizResultResponse } from '../../../../core/models/quiz.models';

@Component({
  selector: 'app-quiz-result',
  standalone: true,
  imports: [RouterLink, DatePipe, DecimalPipe],
  templateUrl: './quiz-result.html',
  styleUrl: './quiz-result.css',
})
export class QuizResult implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly quizService = inject(QuizService);

  readonly result = signal<QuizResultResponse | null>(null);
  readonly loading = signal(false);
  readonly errorMessage = signal('');

  ngOnInit(): void {
    const attemptId = Number(
      this.route.snapshot.paramMap.get('attemptId')
    );

    if (!Number.isInteger(attemptId) || attemptId <= 0) {
      this.errorMessage.set('Invalid quiz attempt ID.');
      return;
    }

    this.loadResult(attemptId);
  }

  loadResult(attemptId: number): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.quizService.getAttemptResult(attemptId).subscribe({
      next: (response) => {
        this.result.set(response);
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Quiz result loading failed:', error);

        this.errorMessage.set(
          'Unable to load this quiz result. Please try again.'
        );

        this.loading.set(false);
      },
    });
  }

  get correctAnswersCount(): number {
    return this.result()?.answers.filter(answer => answer.correct).length ?? 0;
  }

  get incorrectAnswersCount(): number {
    return this.result()?.answers.filter(answer => !answer.correct).length ?? 0;
  }

  retryLoading(): void {
  const attemptId = Number(
    this.route.snapshot.paramMap.get('attemptId')
  );

  if (Number.isInteger(attemptId) && attemptId > 0) {
    this.loadResult(attemptId);
  }
}
}
