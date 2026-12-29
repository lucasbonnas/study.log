import type { Day } from './dates'

export type LessonStatus = 'todo' | 'doing' | 'done'
export type LessonKind = 'video' | 'reading' | 'course' | 'project'

export interface Subject {
  id: string
  title: string
  goal: string
  color: string
  position: number
}

export interface Stage {
  id: string
  subjectId: string
  title: string
  goal: string
  position: number
}

export interface Lesson {
  id: string
  stageId: string
  title: string
  kind: LessonKind
  status: LessonStatus
  optional: boolean
  minutes: number
  url: string | null
  slidesUrl: string | null
  source: string
  topics: string
  why: string
  position: number
  completedOn: Day | null
  lastStudiedAt: string | null
}

export interface Book {
  id: string
  subjectId: string | null
  fileId: string | null
  title: string
  author: string
  url: string | null
  currentPage: number
  totalPages: number
  /** Miniatura da primeira página, criada ao abrir o PDF pela primeira vez. */
  cover: string | null
  lastOpenedAt: string | null
  createdAt: string
}

export const HIGHLIGHT_COLORS = ['yellow', 'green', 'blue', 'pink'] as const
export type HighlightColor = (typeof HIGHLIGHT_COLORS)[number]

export type NoteKind = 'note' | 'summary' | 'question' | 'highlight'

export interface Note {
  id: string
  subjectId: string | null
  lessonId: string | null
  bookId: string | null
  kind: NoteKind
  title: string
  body: string
  quote: string | null
  page: number | null
  /** [x, y, largura, altura], relativos ao tamanho da página. */
  highlightRects: [number, number, number, number][] | null
  /** Sem cor, o destaque é amarelo. */
  highlightColor: HighlightColor | null
  pinned: boolean
  resolved: boolean
  reviewStep: number | null
  reviewDue: Day | null
  createdAt: string
  updatedAt: string
}

export interface StudySession {
  id: string
  lessonId: string | null
  bookId: string | null
  studiedOn: Day
  minutes: number
}

export interface Settings {
  weeklyGoalMinutes: number
  /** A trilha que aparece no painel. Sem escolha, vale a estudada por último. */
  focusSubjectId: string | null
  /** Ao continuar depois de uma pausa, anda para a frente o tempo que ficou parado. */
  timerStartedAt: string | null
  timerPausedAt: string | null
  timerLessonId: string | null
  timerBookId: string | null
}

export interface StudyData {
  subjects: Subject[]
  stages: Stage[]
  lessons: Lesson[]
  sessions: StudySession[]
  notes: Note[]
  books: Book[]
  settings: Settings
}

/** Coleções editáveis, que o repositório sabe gravar. */
export type Collection = Exclude<keyof StudyData, 'settings'>
export type RecordOf<C extends Collection> = StudyData[C][number]
