
export interface Quiz {
  id: number;
  courseId: number;
  lectureId: number | null;
  title: string;
  description: string | null;
  durationMinutes: number;
  passingPercentage: number;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface QuizOption {
  id: number;
  optionText: string;
}

export interface QuizQuestion {
  id: number;
  questionText: string;
  sequenceNumber: number;
  marks: number;
  options: QuizOption[];
}

export interface StartQuizAttemptResponse {
  attemptId: number;
  quizId: number;
  quizTitle: string;
  durationMinutes: number;
  startedAt: string;
  expiresAt: string;
  questions: QuizQuestion[];
}

export interface SubmitQuizRequest {
  answers: {
    questionId: number;
    selectedOptionId: number | null;
  }[];
}

export interface QuizResultResponse {
  attemptId: number;
  quizId: number;
  quizTitle: string;
  score: number;
  totalMarks: number;
  percentage: number;
  passingPercentage: number;
  passed: boolean;
  startedAt: string;
  submittedAt: string;
  answers: AnswerResult[];
}

export interface AnswerResult {
  questionId: number;
  questionText: string;
  selectedOptionId: number;
  selectedOptionText: string;
  correctOptionText: string;
  correct: boolean;
  marksAwarded: number;
  questionMarks: number;
}

export interface QuizAttemptSummary {
  attemptId: number;
  quizId: number;
  quizTitle: string;
  score: number;
  totalMarks: number;
  percentage: number;
  passed: boolean;
  status: 'IN_PROGRESS' | 'SUBMITTED' | 'EXPIRED';
  startedAt: string;
  submittedAt: string | null;
}

// Admin request models

export interface CreateQuizRequest {
  courseId: number;
  lectureId: number | null;
  title: string;
  description: string | null;
  durationMinutes: number;
  passingPercentage: number;
}

export interface UpdateQuizRequest {
  title: string;
  description: string | null;
  durationMinutes: number;
  passingPercentage: number;
}

export interface QuizQuestionRequest {
  questionText: string;
  sequenceNumber: number;
  marks: number;
  options: {
    optionText: string;
    correct: boolean;
  }[];
}

export interface RevisionQuestion {
  attemptId: number;
  quizId: number;
  quizTitle: string;
  courseId: number;
  courseTitle: string;
  lectureId: number | null;
  questionId: number;
  questionText: string;
  selectedOptionText: string | null;
  correctOptionText: string;
  answeredCorrectly: boolean;
  unanswered: boolean;
}

export type CreateQuestionRequest = QuizQuestionRequest;
export type UpdateQuestionRequest = QuizQuestionRequest;
