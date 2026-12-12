
export interface LectureNote {
  id: number;
  lectureId: number;
  lectureTitle: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface LectureNotePage {
  content: LectureNote[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

export interface CreateLectureNoteRequest {
  title: string;
  content: string;
}

export interface UpdateLectureNoteRequest {
  title: string;
  content: string;
}
