
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import {
  LectureNote,
  LectureNotePage,
  CreateLectureNoteRequest,
  UpdateLectureNoteRequest
} from '../models/lecture-note.model';

@Injectable({
  providedIn: 'root'
})
export class LectureNoteService {

  private readonly http = inject(HttpClient);

  private readonly apiUrl = 'http://localhost:8080/api/v1/me/notes';

  // Get all notes of the logged-in student
  getMyNotes(
    page: number = 0,
    size: number = 100
  ): Observable<LectureNotePage> {
    return this.http.get<LectureNotePage>(
      `${this.apiUrl}?page=${page}&size=${size}`
    );
  }

  // Get notes for a particular lecture
  getNotesForLecture(lectureId: number): Observable<LectureNote[]> {
    return this.http.get<LectureNote[]>(
      `${this.apiUrl}/lectures/${lectureId}`
    );
  }

  // Create a note
  createNote(
    lectureId: number,
    request: CreateLectureNoteRequest
  ): Observable<LectureNote> {
    return this.http.post<LectureNote>(
      `${this.apiUrl}/lectures/${lectureId}`,
      request
    );
  }

  // Update an existing note
  updateNote(
    noteId: number,
    request: UpdateLectureNoteRequest
  ): Observable<LectureNote> {
    return this.http.put<LectureNote>(
      `${this.apiUrl}/${noteId}`,
      request
    );
  }

  // Delete a note
  deleteNote(noteId: number): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/${noteId}`
    );
  }
}
