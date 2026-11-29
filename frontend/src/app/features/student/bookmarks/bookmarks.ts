
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { BookmarkService } from '../../../core/services/bookmark.service';
import { LectureBookmark } from '../../../core/models/bookmark.model';

interface SavedLecture {
  id: number;
  lectureId: number;
  courseId: number;
  title: string;
  courseTitle: string;
  moduleTitle: string;
  duration: string;
  type: 'video';
  savedDate: string;
}

@Component({
  selector: 'app-bookmarks',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './bookmarks.html'
})
export class Bookmarks {

  private readonly bookmarkService = inject(BookmarkService);

  readonly searchQuery = signal('');
  readonly selectedType = signal('all');

  readonly savedLectures = signal<SavedLecture[]>([]);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');

  readonly filteredBookmarks = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const type = this.selectedType();

    return this.savedLectures().filter(item => {
      const matchesSearch =
        item.title.toLowerCase().includes(query) ||
        item.courseTitle.toLowerCase().includes(query) ||
        item.moduleTitle.toLowerCase().includes(query);

      const matchesType = type === 'all' || type === 'video';

      return matchesSearch && matchesType;
    });
  });

  readonly videoCount = computed(() => this.savedLectures().length);

  // The current bookmark API only supports lecture bookmarks.
  readonly quizCount = computed(() => 0);

  constructor() {
    this.loadBookmarks();
  }

  loadBookmarks(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.bookmarkService.getMyBookmarks(0, 100)
      .subscribe({
        next: (response) => {
          const bookmarks = response.content
            .filter(item => item.courseId !== null)
            .map(item => this.mapBookmark(item));

          this.savedLectures.set(bookmarks);
          this.isLoading.set(false);
        },
        error: (error) => {
          console.error('Failed to load bookmarks:', error);
          this.errorMessage.set(
            'Unable to load your bookmarks. Please try again.'
          );
          this.isLoading.set(false);
        }
      });
  }

  private mapBookmark(item: LectureBookmark): SavedLecture {
    return {
      id: item.id,
      lectureId: item.lectureId,
      courseId: item.courseId!,
      title: item.lectureTitle,
      courseTitle: item.courseTitle ?? 'Unknown course',
      moduleTitle: item.moduleTitle ?? 'Unknown module',
      duration: this.formatDuration(item.durationSeconds),
      type: 'video',
      savedDate: this.formatDate(item.createdAt)
    };
  }

  private formatDuration(seconds: number | null): string {
    if (seconds === null || seconds <= 0) {
      return 'Duration unavailable';
    }

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return remainingSeconds > 0
      ? `${minutes} min ${remainingSeconds} sec`
      : `${minutes} min`;
  }

  private formatDate(date: string): string {
    return new Date(date).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  }

  removeBookmark(bookmarkId: number): void {
    const bookmark = this.savedLectures()
      .find(item => item.id === bookmarkId);

    if (!bookmark) return;

    this.bookmarkService.removeBookmark(bookmark.lectureId)
      .subscribe({
        next: () => {
          this.savedLectures.update(items =>
            items.filter(item => item.id !== bookmarkId)
          );
        },
        error: (error) => {
          console.error('Failed to remove bookmark:', error);
          this.errorMessage.set('Unable to remove this bookmark.');
        }
      });
  }

  clearBookmarks(): void {
    const bookmarks = this.savedLectures();

    if (bookmarks.length === 0) return;

    this.isLoading.set(true);
    this.errorMessage.set('');

    forkJoin(
      bookmarks.map(item =>
        this.bookmarkService.removeBookmark(item.lectureId)
      )
    ).subscribe({
      next: () => {
        this.savedLectures.set([]);
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('Failed to clear bookmarks:', error);
        this.errorMessage.set(
          'Some bookmarks could not be removed. Please refresh the page.'
        );
        this.isLoading.set(false);
        this.loadBookmarks();
      }
    });
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.selectedType.set('all');
  }
}
