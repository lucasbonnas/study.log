import type { Book, Lesson, Note, StudyData } from '../domain/types'

export const emptyData = (): StudyData => ({
  subjects: [],
  stages: [],
  lessons: [],
  sessions: [],
  notes: [],
  books: [],
  settings: {
    weeklyGoalMinutes: 300,
    focusSubjectId: null,
    timerStartedAt: null,
    timerPausedAt: null,
    timerLessonId: null,
    timerBookId: null,
  },
})

export const makeLesson = (changes: Partial<Lesson> = {}): Lesson => ({
  id: 'l',
  stageId: 'a',
  title: 'Aula',
  kind: 'video',
  status: 'todo',
  optional: false,
  minutes: 0,
  url: null,
  slidesUrl: null,
  source: '',
  topics: '',
  why: '',
  position: 0,
  completedOn: null,
  lastStudiedAt: null,
  ...changes,
})

export const makeNote = (changes: Partial<Note> = {}): Note => ({
  id: 'n',
  subjectId: null,
  lessonId: null,
  bookId: null,
  kind: 'note',
  title: '',
  body: '',
  quote: null,
  page: null,
  highlightRects: null,
  highlightColor: null,
  pinned: false,
  resolved: false,
  reviewStep: null,
  reviewDue: null,
  createdAt: '2026-12-01T12:00:00.000Z',
  updatedAt: '2026-12-01T12:00:00.000Z',
  ...changes,
})

export const makeBook = (changes: Partial<Book> = {}): Book => ({
  id: 'b',
  subjectId: null,
  fileId: null,
  title: 'Livro',
  author: '',
  url: null,
  currentPage: 0,
  totalPages: 0,
  cover: null,
  lastOpenedAt: null,
  createdAt: '2026-12-01T12:00:00.000Z',
  ...changes,
})
