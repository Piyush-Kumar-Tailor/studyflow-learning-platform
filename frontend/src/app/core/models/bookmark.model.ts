
export interface LectureBookmark {
  id: number;
  lectureId: number;
  lectureTitle: string;
  courseId: number | null;
  courseTitle: string | null;
  moduleTitle: string | null;
  youtubeVideoId: string | null;
  durationSeconds: number | null;
  createdAt: string;
}

export interface BookmarkPage {
  content: LectureBookmark[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}
