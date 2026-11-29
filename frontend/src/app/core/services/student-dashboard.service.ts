import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { StudentLearningAnalytics } from '../models/student-quiz-analytics.model'; 

import { StudentDashboardResponse } from '../models/dashboard.models';
import { StudentQuizAnalytics } from '../models/student-quiz-analytics.model';

@Injectable({
  providedIn: 'root'
})
export class StudentDashboardService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = 'http://localhost:8080/api/v1';

  getDashboard(): Observable<StudentDashboardResponse> {
    return this.http.get<StudentDashboardResponse>(
      `${this.apiUrl}/me/dashboard`
    );
  }

  getQuizAnalytics(): Observable<StudentQuizAnalytics> {
    return this.http.get<StudentQuizAnalytics>(
      `${this.apiUrl}/me/dashboard/quiz-analytics`
    );
  }

  getLearningAnalytics(): Observable<StudentLearningAnalytics> {
  return this.http.get<StudentLearningAnalytics>(
    `${this.apiUrl}/me/dashboard/learning-analytics`
  );
}
}