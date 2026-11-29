
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import {
  LectureBookmark,
  BookmarkPage
} from '../models/bookmark.model';

@Injectable({
  providedIn: 'root'
})
export class BookmarkService {

  private readonly http = inject(HttpClient);

  private readonly apiUrl = 'http://localhost:8080/api/v1/me/bookmarks';

  // Get bookmarks of the logged-in student
  getMyBookmarks(
    page: number = 0,
    size: number = 10
  ): Observable<BookmarkPage> {
    return this.http.get<BookmarkPage>(
      `${this.apiUrl}?page=${page}&size=${size}`
    );
  }

  // Add a lecture to bookmarks
  addBookmark(lectureId: number): Observable<LectureBookmark> {
    return this.http.post<LectureBookmark>(
      `${this.apiUrl}/lectures/${lectureId}`,
      {}
    );
  }

  // Remove a lecture from bookmarks
  removeBookmark(lectureId: number): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/lectures/${lectureId}`
    );
  }
}
