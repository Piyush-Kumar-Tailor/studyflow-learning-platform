import { Component, inject, signal, OnInit, DestroyRef } from '@angular/core';
import {
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet
} from '@angular/router';
import { DatePipe } from '@angular/common';

import { interval } from 'rxjs';
import { startWith, switchMap, catchError } from 'rxjs/operators';
import { EMPTY } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { ThemeToggle } from '../../components/theme-toggle/theme-toggle';
import { AuthService } from '../../../core/auth/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { NotificationResponse } from '../../../core/models/notification.models';

@Component({
  selector: 'app-student-layout',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet, ThemeToggle, DatePipe],
  templateUrl: './student-layout.html'
})
export class StudentLayout implements OnInit {
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly mobileMenuOpen = signal(false);

  private readonly notificationService = inject(NotificationService);

  private readonly destroyRef = inject(DestroyRef);

  readonly unreadCount = signal(0);

  readonly notifications = signal<NotificationResponse[]>([]);
  readonly showNotifications = signal(false);
  readonly notificationsLoading = signal(false);

  readonly notificationPage = signal(0);
  readonly hasMoreNotifications = signal(false);

  ngOnInit(): void {
    interval(30000)
      .pipe(
        startWith(0),
        switchMap(() =>
          this.notificationService.getUnreadCount().pipe(
            catchError(error => {
              console.error('Failed to refresh unread count:', error);
              return EMPTY;
            })
          )
        ),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(response => {
        this.unreadCount.set(response.unreadCount);
      });
  }

  loadUnreadCount(): void {
    this.notificationService.getUnreadCount().subscribe({
      next: (response) => {
        this.unreadCount.set(response.unreadCount);
      },
      error: (error) => {
        console.error('Failed to load unread notifications:', error);
      }
    });
  }

  getNotificationIcon(type: string): string {
    switch (type.toUpperCase()) {
      case 'ENROLLMENT':
        return '📚';

      case 'QUIZ_RESULT':
        return '📝';

      case 'ANNOUNCEMENT':
        return '📢';

      case 'REMINDER':
        return '⏰';

      case 'COURSE_UPDATE':
        return '🎓';

      default:
        return '🔔';
    }
  }

  toggleNotifications(): void {
    this.showNotifications.update(value => !value);

    if (this.showNotifications()) {
      this.loadNotifications();
    }
  }

  loadNotifications(): void {
    this.notificationsLoading.set(true);
    this.notificationPage.set(0);

    this.notificationService.getMyNotifications(0, 10).subscribe({
      next: (response) => {
        this.notifications.set(response.content);
        this.notificationPage.set(response.number);
        this.hasMoreNotifications.set(!response.last);
        this.notificationsLoading.set(false);
      },
      error: (error) => {
        console.error('Failed to load notifications:', error);
        this.notificationsLoading.set(false);
      }
    });
  }

  loadMoreNotifications(): void {
    if (this.notificationsLoading() || !this.hasMoreNotifications()) {
      return;
    }

    const nextPage = this.notificationPage() + 1;
    this.notificationsLoading.set(true);

    this.notificationService.getMyNotifications(nextPage, 10).subscribe({
      next: (response) => {
        this.notifications.update(current => [
          ...current,
          ...response.content
        ]);

        this.notificationPage.set(response.number);
        this.hasMoreNotifications.set(!response.last);
        this.notificationsLoading.set(false);
      },
      error: (error) => {
        console.error('Failed to load more notifications:', error);
        this.notificationsLoading.set(false);
      }
    });
  }

  markNotificationAsRead(notification: NotificationResponse): void {
    // Already read: navigate directly.
    if (notification.read) {
      this.navigateToNotification(notification);
      return;
    }

    // Mark as read before navigating.
    this.notificationService.markAsRead(notification.id).subscribe({
      next: (updatedNotification) => {
        this.notifications.update(items =>
          items.map(item =>
            item.id === updatedNotification.id
              ? updatedNotification
              : item
          )
        );

        this.unreadCount.update(count => Math.max(0, count - 1));

        this.navigateToNotification(notification);
      },
      error: (error) => {
        console.error('Failed to mark notification as read:', error);
      }
    });
  }

  private navigateToNotification(notification: NotificationResponse): void {
    this.showNotifications.set(false);

    if (!notification.referenceId) {
      return;
    }

    switch (notification.type.toUpperCase()) {
      case 'ENROLLMENT':
        this.router.navigate([
          '/student/courses',
          notification.referenceId
        ]);
        break;

      case 'QUIZ_RESULT':
        this.router.navigate([
          '/student/quizzes',
          notification.referenceId
        ]);
        break;

      default:
        console.log(
          'No navigation configured for notification type:',
          notification.type
        );
        break;
    }
  }

  markAllNotificationsAsRead(): void {
    if (this.unreadCount() === 0) {
      return;
    }

    this.notificationService.markAllAsRead().subscribe({
      next: () => {
        this.notifications.update(items =>
          items.map(notification => ({
            ...notification,
            read: true
          }))
        );

        this.unreadCount.set(0);
      },
      error: (error) => {
        console.error('Failed to mark all notifications as read:', error);
      }
    });
  }

  deleteNotification(notificationId: number): void {
    this.notificationService.deleteNotification(notificationId).subscribe({
      next: () => {
        const notification = this.notifications().find(
          item => item.id === notificationId
        );

        this.notifications.update(items =>
          items.filter(item => item.id !== notificationId)
        );

        if (notification && !notification.read) {
          this.unreadCount.update(count => Math.max(0, count - 1));
        }
      },
      error: (error) => {
        console.error('Failed to delete notification:', error);
      }
    });
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update(value => !value);
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  logout(): void {
    this.authService.logout();
    this.router.navigateByUrl('/auth/login');
  }
}