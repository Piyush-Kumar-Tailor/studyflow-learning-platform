
import {
  Component,
  computed,
  inject,
  OnDestroy,
  OnInit,
  signal
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { QuizService } from '../../../../core/services/quiz.service';
import {
  QuizQuestion,
  QuizResultResponse,
  SubmitQuizRequest
} from '../../../../core/models/quiz.models';

@Component({
  selector: 'app-quiz-attempt',
  standalone: true,
  imports: [RouterLink, DecimalPipe],
  templateUrl: './quiz-attempt.html',
  styleUrl: './quiz-attempt.css'
})
export class QuizAttempt implements OnInit, OnDestroy {

  private readonly route = inject(ActivatedRoute);
  private readonly quizService = inject(QuizService);

  readonly quizTitle = signal('Loading quiz...');
  readonly questions = signal<QuizQuestion[]>([]);

  readonly attemptId = signal<number | null>(null);
  readonly expiresAt = signal<string | null>(null);

  readonly currentIndex = signal(0);
  readonly selectedAnswers = signal<Record<number, number>>({});

  readonly loading = signal(true);
  readonly submitting = signal(false);
  readonly submitted = signal(false);

  readonly errorMessage = signal('');
  readonly submitError = signal('');

  readonly remainingSeconds = signal(0);
  readonly timeExpired = signal(false);

  readonly result = signal<QuizResultResponse | null>(null);


  readonly correctAnswersCount = computed(

    () => this.result()?.answers.filter(answer => answer.correct).length ?? 0
  );
  readonly incorrectAnswersCount = computed(
    () => this.result()?.answers.filter(answer => !answer.correct).length ?? 0
  );


  private timerId?: ReturnType<typeof setInterval>;

  readonly currentQuestion = computed(
    () => this.questions()[this.currentIndex()] ?? null
  );

  readonly answeredCount = computed(
    () => Object.keys(this.selectedAnswers()).length
  );

  readonly progress = computed(() => {
    const total = this.questions().length;

    return total > 0
      ? (this.answeredCount() / total) * 100
      : 0;
  });

  readonly allQuestionsAnswered = computed(
    () => this.questions().length > 0 &&
      this.answeredCount() === this.questions().length
  );

  ngOnInit(): void {
    this.loadQuizAttempt();
  }

  ngOnDestroy(): void {
    this.stopTimer();
  }

  private loadQuizAttempt(): void {
    const quizId = Number(this.route.snapshot.paramMap.get('quizId'));

    if (!Number.isInteger(quizId) || quizId <= 0) {
      this.errorMessage.set('Invalid quiz ID.');
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    this.quizService.startAttempt(quizId).subscribe({
      next: response => {
        this.attemptId.set(response.attemptId);
        this.quizTitle.set(response.quizTitle);
        this.questions.set(response.questions);
        this.expiresAt.set(response.expiresAt);

        this.currentIndex.set(0);
        this.selectedAnswers.set({});

        this.loading.set(false);
        this.startTimer(response.expiresAt);
      },
      error: error => {
        console.error('Failed to start quiz attempt:', error);

        this.errorMessage.set(
          error.error?.message ||
          'Unable to start this quiz. It may be unavailable or you may already have an active attempt.'
        );

        this.loading.set(false);
      }
    });
  }

  private startTimer(expiresAt: string): void {
    this.stopTimer();

    const expiryTime = new Date(expiresAt).getTime();

    if (Number.isNaN(expiryTime)) {
      this.errorMessage.set('Invalid quiz expiry time received.');
      return;
    }

    const updateRemainingTime = () => {
      const remaining = Math.max(
        0,
        Math.ceil((expiryTime - Date.now()) / 1000)
      );

      this.remainingSeconds.set(remaining);

      if (remaining <= 0) {
        this.timeExpired.set(true);
        this.stopTimer();
        this.submitQuiz(true);
      }
    };

    updateRemainingTime();

    if (this.remainingSeconds() > 0) {
      this.timerId = setInterval(updateRemainingTime, 1000);
    }
  }

  selectAnswer(optionId: number): void {
    if (this.submitted() || this.timeExpired()) {
      return;
    }

    const question = this.currentQuestion();

    if (!question) {
      return;
    }

    this.selectedAnswers.update(answers => ({
      ...answers,
      [question.id]: optionId
    }));
  }

  isSelected(optionId: number): boolean {
    const question = this.currentQuestion();

    if (!question) {
      return false;
    }

    return this.selectedAnswers()[question.id] === optionId;
  }

  goToQuestion(index: number): void {
    if (
      index < 0 ||
      index >= this.questions().length ||
      this.submitted()
    ) {
      return;
    }

    this.currentIndex.set(index);
  }

  nextQuestion(): void {
    this.goToQuestion(this.currentIndex() + 1);
  }

  previousQuestion(): void {
    this.goToQuestion(this.currentIndex() - 1);
  }

  submitQuiz(isAutomatic = false): void {
    if (
      this.submitted() ||
      this.submitting() ||
      (this.timeExpired() && !isAutomatic)
    ) {
      return;
    }

    if (!isAutomatic && !this.allQuestionsAnswered()) {
      this.submitError.set(
        'Please answer all questions before submitting.'
      );
      return;
    }
    const attemptId = this.attemptId();

    if (!attemptId) {
      this.submitError.set('Quiz attempt not found.');
      return;
    }

    const answers: SubmitQuizRequest['answers'] =
      this.questions().map(question => ({
        questionId: question.id,
        selectedOptionId: this.selectedAnswers()[question.id] ?? null
      }));

    const request: SubmitQuizRequest = { answers };

    this.submitting.set(true);
    this.submitError.set('');

    this.quizService.submitAttempt(attemptId, request).subscribe({
      next: response => {
        this.result.set(response);
        this.submitted.set(true);
        this.submitting.set(false);
        this.stopTimer();
      },
      error: error => {
        console.error('Quiz submission failed:', error);

        this.submitError.set(
          error.error?.message ||
          'Unable to submit your quiz. Please try again.'
        );

        this.submitting.set(false);
      }
    });
  }

  formatTime(): string {
    const minutes = Math.floor(this.remainingSeconds() / 60);
    const seconds = this.remainingSeconds() % 60;

    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  private stopTimer(): void {
    if (this.timerId !== undefined) {
      clearInterval(this.timerId);
      this.timerId = undefined;
    }
  }
}
