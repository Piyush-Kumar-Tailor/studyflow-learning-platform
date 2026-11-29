export interface StudentQuizAnalytics {
  totalAttempts: number;
  passedAttempts: number;
  failedAttempts: number;
  passRate: number;
  averagePercentage: number;
  recentAttempts: RecentQuizAttempt[];
}

export interface StudentLearningAnalytics {
  totalStudySeconds: number;
  totalStudyMinutes: number;
  activeDays: number;
  currentStreak: number;
  longestStreak: number;
  dailyActivity: DailyLearningActivity[];
}

export interface DailyLearningActivity {
  date: string;
  watchedSeconds: number;
  watchedMinutes: number;
}                               

export interface RecentQuizAttempt {
  attemptId: number;
  quizId: number;
  quizTitle: string;
  score: number;
  totalMarks: number;
  percentage: number;
  passed: boolean;
  status: 'IN_PROGRESS' | 'SUBMITTED' | 'EXPIRED';
  submittedAt: string | null;
}