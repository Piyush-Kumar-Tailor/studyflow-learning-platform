
import { Component, computed, signal, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LectureNote } from '../../../core/models/lecture-note.model';
import { LectureNoteService } from '../../../core/services/lecture-note.service';
import { EnrollmentProgressService } from '../../../core/services/enrollment-progress.service';
import { CurriculumService } from '../../../core/services/curriculum.service';
import { EnrollmentResponse } from '../../../core/models/enrollment.models';
import { LectureResponse } from '../../../core/models/curriculum.models';
import { DatePipe } from '@angular/common';



@Component({
  selector: 'app-notes',
  standalone: true,
  imports: [FormsModule, DatePipe],
  templateUrl: './notes.html'
})
export class Notes {
  readonly notes = signal<LectureNote[]>([]);


  readonly searchQuery = signal('');
  readonly selectedCategory = signal('All');
  readonly editorOpen = signal(false);
  readonly editingNoteId = signal<number | null>(null);
  readonly selectedNote = signal<LectureNote | null>(null);

  private readonly enrollmentService = inject(EnrollmentProgressService);
  private readonly curriculumService = inject(CurriculumService);

  readonly enrollments = signal<EnrollmentResponse[]>([]);
  readonly availableLectures = signal<LectureResponse[]>([]);

  readonly selectedCourseId = signal<number | null>(null);
  readonly selectedLectureId = signal<number | null>(null);

  readonly noteTitle = signal('');
  readonly noteContent = signal('');
  private readonly lectureNoteService = inject(LectureNoteService);

  readonly categories = computed(() =>
    [...new Set(
      this.notes()
        .map(note => note.lectureTitle)
        .filter(Boolean)
    )]
  );

  readonly filteredNotes = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const category = this.selectedCategory();

    return this.notes().filter(note => {
      const matchesQuery =
        note.title.toLowerCase().includes(query) ||
        note.content.toLowerCase().includes(query) ||
        note.lectureTitle.toLowerCase().includes(query);

      const matchesCategory =
        category === 'All' || note.lectureTitle === category;

      return matchesQuery && matchesCategory;
    });
  });

  constructor() {
    this.loadNotes();
    this.loadEnrollments();
  }

  loadNotes(): void {
    this.lectureNoteService.getMyNotes(0, 100).subscribe({
      next: (response) => {
        this.notes.set(response.content);
      },
      error: (error) => {
        console.log("Failed to load the notes : ", error);
      }
    });
  }

  loadCourseLectures(courseId: number): void {
    this.selectedCourseId.set(courseId);
    this.selectedLectureId.set(null);
    this.availableLectures.set([]);

    this.curriculumService.getCourseCurriculum(courseId).subscribe({
      next: (curriculum) => {
        const lectures = curriculum.modules.flatMap(
          module => module.lectures
        );

        this.availableLectures.set(lectures);
      },
      error: (error) => {
        console.error('Failed to load course lectures:', error);
      }
    });
  }

  openNewNote(): void {
    this.editingNoteId.set(null);
    this.noteTitle.set('');
    this.noteContent.set('');

    this.selectedCourseId.set(null);
    this.selectedLectureId.set(null);
    this.availableLectures.set([]);

    this.editorOpen.set(true);
  }

  openNoteDetails(note: LectureNote): void {
    this.selectedNote.set(note);
  }

  closeNoteDetails(): void {
    this.selectedNote.set(null);
  }

  loadEnrollments(): void {
    this.enrollmentService.getMyEnrollments().subscribe({
      next: (enrollments) => {
        this.enrollments.set(enrollments);
      },
      error: (error) => {
        console.error('Failed to load enrolled courses:', error);
      }
    });
  }

  editNote(note: LectureNote): void {
    this.selectedNote.set(null);
    this.editingNoteId.set(note.id);
    this.noteTitle.set(note.title);
    this.noteContent.set(note.content);
    this.editorOpen.set(true);
  }

  saveNote(): void {
    const title = this.noteTitle().trim();
    const content = this.noteContent().trim();
    const editingId = this.editingNoteId();

    if (!title || !content) return;

    // Updating an existing backend note
    if (editingId !== null) {
      this.lectureNoteService.updateNote(editingId, {
        title,
        content
      }).subscribe({
        next: (updatedNote) => {
          this.notes.update(items =>
            items.map(note =>
              note.id === editingId ? updatedNote : note
            )
          );

          this.closeEditor();
        },
        error: (error) => {
          console.error('Failed to update note:', error);
        }
      });

      return;
    }

    const lectureId = this.selectedLectureId();

    if (lectureId === null) {
      return;
    }

    this.lectureNoteService.createNote(lectureId, {
      title,
      content
    }).subscribe({
      next: (createdNote) => {
        this.notes.update(items => [createdNote, ...items]);
        this.closeEditor();
      },
      error: (error) => {
        console.error('Failed to create note:', error);
      }
    });
  }

  deleteNote(id: number): void {
    this.lectureNoteService.deleteNote(id).subscribe({
      next: () => {
        this.notes.update(items =>
          items.filter(note => note.id !== id)
        );
      },
      error: (error) => {
        console.error('Failed to delete note:', error);
      }
    });
  }

  closeEditor(): void {
    this.editorOpen.set(false);
    this.editingNoteId.set(null);
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.selectedCategory.set('All');
  }

  getPreview(content: string): string {
    return content.length > 150
      ? content.slice(0, 150) + '...'
      : content;
  }
}
