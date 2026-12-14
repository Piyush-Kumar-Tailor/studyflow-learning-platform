import { Component, OnInit, inject, signal, computed } from '@angular/core';

import { QuizService } from '../../../core/services/quiz.service';
import { RevisionQuestion } from '../../../core/models/quiz.models';
import { BookmarkService } from '../../../core/services/bookmark.service';
import { LectureBookmark } from '../../../core/models/bookmark.model';
import { LectureNoteService } from '../../../core/services/lecture-note.service';
import { LectureNote } from '../../../core/models/lecture-note.model';

@Component({
  selector: 'app-revision-center',
  standalone: true,
  templateUrl: './revision-center.html',
  styleUrl: './revision-center.css',
})
export class RevisionCenter implements OnInit {
  private readonly quizService = inject(QuizService);

  readonly questions = signal<RevisionQuestion[]>([]);
  readonly loading = signal(false);
  readonly errorMessage = signal('');

  private readonly bookmarkService = inject(BookmarkService);

  readonly bookmarks = signal<LectureBookmark[]>([]);
  readonly bookmarksLoading = signal(false);
  readonly bookmarksErrorMessage = signal('');

  readonly bookmarkTotal = signal(0);
  readonly noteTotal = signal(0);

  private readonly lectureNoteService = inject(LectureNoteService);

  readonly notes = signal<LectureNote[]>([]);
  readonly notesLoading = signal(false);
  readonly notesErrorMessage = signal('');

  readonly totalReviewItems = computed(
    () => this.questions().length + this.bookmarkTotal() + this.noteTotal()
  );

  readonly questionCount = computed(() => this.questions().length);
  readonly bookmarkCount = computed(() => this.bookmarkTotal());
  readonly noteCount = computed(() => this.noteTotal());



  ngOnInit(): void {
    this.loadRevisionQuestions();
    this.loadBookmarks();
    this.loadNotes();
  }

  loadNotes(): void {
    this.notesLoading.set(true);
    this.notesErrorMessage.set('');

    this.lectureNoteService.getMyNotes(0, 100).subscribe({
      next: (response) => {
        this.notes.set(response.content);
        this.noteTotal.set(response.totalElements);
        this.notesLoading.set(false);
      },
      error: (error) => {
        console.error('Notes loading failed:', error);
        this.notesErrorMessage.set(
          'Unable to load your notes. Please try again.'
        );
        this.notesLoading.set(false);
      },
    });
  }


  loadBookmarks(): void {
    this.bookmarksLoading.set(true);
    this.bookmarksErrorMessage.set('');

    this.bookmarkService.getMyBookmarks(0, 100).subscribe({
      next: (response) => {
        this.bookmarks.set(response.content);
        this.bookmarkTotal.set(response.totalElements);
        this.bookmarksLoading.set(false);
      },
      error: (error) => {
        console.error('Bookmarks loading failed:', error);
        this.bookmarksErrorMessage.set(
          'Unable to load your bookmarked lectures. Please try again.'
        );
        this.bookmarksLoading.set(false);
      },
    });
  }

  loadRevisionQuestions(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.quizService.getMyRevisionQuestions().subscribe({
      next: (questions) => {
        this.questions.set(questions);
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Revision questions loading failed:', error);
        this.errorMessage.set(
          'Unable to load your revision questions. Please try again.'
        );
        this.loading.set(false);
      },
    });
  }
}