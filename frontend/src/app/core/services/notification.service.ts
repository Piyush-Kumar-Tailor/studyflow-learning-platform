import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import {
  NotificationResponse,
  NotificationUnreadCountResponse,
  NotificationPageResponse
} from '../models/notification.models';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {

  private readonly http = inject(HttpClient);

  // Keep this consistent with your existing CourseReviewService API URL.
  private readonly apiUrl = 'http://localhost:8080/api/v1/me/notifications';

  getMyNotifications(
    page = 0,
    size = 10
  ): Observable<NotificationPageResponse> {
    const params = new HttpParams()
      .set('page', page)
      .set('size', size);

    return this.http.get<NotificationPageResponse>(
      this.apiUrl,
      { params }
    );
  }

  getUnreadNotifications(
    page = 0,
    size = 10
  ): Observable<NotificationPageResponse> {
    const params = new HttpParams()
      .set('page', page)
      .set('size', size);

    return this.http.get<NotificationPageResponse>(
      `${this.apiUrl}/unread`,
      { params }
    );
  }

  getUnreadCount(): Observable<NotificationUnreadCountResponse> {
    return this.http.get<NotificationUnreadCountResponse>(
      `${this.apiUrl}/unread-count`
    );
  }

  markAsRead(notificationId: number): Observable<NotificationResponse> {
    return this.http.patch<NotificationResponse>(
      `${this.apiUrl}/${notificationId}/read`,
      {}
    );
  }

  markAllAsRead(): Observable<number> {
    return this.http.patch<number>(
      `${this.apiUrl}/read-all`,
      {}
    );
  }

  deleteNotification(notificationId: number): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/${notificationId}`
    );
  }
}