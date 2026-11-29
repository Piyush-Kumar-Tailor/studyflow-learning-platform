
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { QuizService } from '../../../../core/services/quiz.service';
import { DecimalPipe } from '@angular/common';
import { QuizAttemptSummary } from '../../../../core/models/quiz.models';

@Component({
  selector: 'app-my-quiz-attempts',
  standalone: true,
  imports: [RouterLink, DecimalPipe],
  templateUrl: './my-quiz-attempts.html',
  styleUrl: './my-quiz-attempts.css',
})
export class MyQuizAttempts implements OnInit {
  private readonly quizService = inject(QuizService);

  readonly attempts = signal<QuizAttemptSummary[]>([]);
  readonly loading = signal(false);
  readonly errorMessage = signal('');

  readonly currentPage = signal(0);
  readonly totalPages = signal(0);
  readonly totalElements = signal(0);
  readonly pageSize = 10;

  ngOnInit(): void {
    this.loadAttempts();
  }

  loadAttempts(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.quizService
      .getMyAttempts(this.currentPage(), this.pageSize)
      .subscribe({
        next: (response) => {
          this.attempts.set(response.content);
          this.totalPages.set(response.totalPages);
          this.totalElements.set(response.totalElements);
          this.loading.set(false);
        },
        error: (error) => {
          console.error('Quiz attempts loading failed:', error);

          this.errorMessage.set(
            'Unable to load your quiz attempts. Please try again.'
          );

          this.loading.set(false);
        },
      });
  }

  previousPage(): void {
    if (this.currentPage() > 0) {
      this.currentPage.update(page => page - 1);
      this.loadAttempts();
    }
  }

  nextPage(): void {
    if (this.currentPage() + 1 < this.totalPages()) {
      this.currentPage.update(page => page + 1);
      this.loadAttempts();
    }
  }

  formatDate(date: string | null): string {
    if (!date) return 'Not submitted';

    return new Date(date).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  getStatusLabel(status: string): string {
    switch (status) {
      case 'SUBMITTED':
        return 'Submitted';
      case 'IN_PROGRESS':
        return 'In Progress';
      case 'EXPIRED':
        return 'Expired';
      default:
        return status;
    }
  }
}
