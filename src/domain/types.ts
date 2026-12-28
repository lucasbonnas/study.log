export type LessonStatus = 'todo' | 'doing' | 'done'
export type LessonKind = 'video' | 'reading' | 'course' | 'project'
export type NoteKind = 'note' | 'summary' | 'question' | 'highlight'

export interface Lesson {
  id: string
  title: string
  kind: LessonKind
  status: LessonStatus
  optional: boolean
  minutes: number
  url?: string
  slidesUrl?: string
  source?: string
  topics?: string
  why?: string
}

export interface Stage {
  id: string
  title: string
  goal: string
  lessons: Lesson[]
}

export interface Subject {
  id: string
  title: string
  goal: string
  color: string
  stages: Stage[]
}
