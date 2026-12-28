import { formatMinutes } from './dates'
import type { Lesson, LessonKind, LessonStatus } from './types'

export const KIND_LABEL: Record<LessonKind, string> = {
  video: 'Vídeo',
  reading: 'Leitura',
  course: 'Curso',
  project: 'Projeto',
}

export const STATUS_LABEL: Record<LessonStatus, string> = {
  todo: 'A fazer',
  doing: 'Em andamento',
  done: 'Concluída',
}

export const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`

export const openLabel = ({ kind }: Lesson) =>
  kind === 'video' ? 'Assistir' : kind === 'project' ? 'Abrir' : 'Ler'

export const lessonDetails = (lesson: Lesson) =>
  [lesson.source, KIND_LABEL[lesson.kind], lesson.minutes ? formatMinutes(lesson.minutes) : '']
    .filter(Boolean)
    .join(', ')
