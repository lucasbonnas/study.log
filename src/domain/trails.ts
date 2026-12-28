import type { Lesson, Stage, StudyData, Subject } from './types'

export interface Progress {
  done: number
  total: number
  percent: number
}

const byPosition = (a: { position: number }, b: { position: number }) => a.position - b.position

export const sortedSubjects = (data: StudyData): Subject[] => data.subjects.toSorted(byPosition)

export const stagesOf = (data: StudyData, subjectId: string): Stage[] =>
  data.stages.filter((stage) => stage.subjectId === subjectId).toSorted(byPosition)

export const lessonsOf = (data: StudyData, stageId: string): Lesson[] =>
  data.lessons.filter((lesson) => lesson.stageId === stageId).toSorted(byPosition)

export const lessonsOfSubject = (data: StudyData, subjectId: string): Lesson[] =>
  stagesOf(data, subjectId).flatMap((stage) => lessonsOf(data, stage.id))

export function subjectOfLesson(data: StudyData, lesson: Lesson): Subject | undefined {
  const stage = data.stages.find(({ id }) => id === lesson.stageId)
  return data.subjects.find(({ id }) => id === stage?.subjectId)
}

/** Opcionais não contam, a não ser que tudo seja opcional. */
export function requiredLessons(lessons: Lesson[]): Lesson[] {
  const required = lessons.filter((lesson) => !lesson.optional)
  return required.length ? required : lessons
}

export function progressOf(lessons: Lesson[]): Progress {
  const required = requiredLessons(lessons)
  const done = required.filter((lesson) => lesson.status === 'done').length
  const total = required.length
  return { done, total, percent: total ? Math.round((done / total) * 100) : 0 }
}

export const remainingMinutes = (lessons: Lesson[]): number =>
  requiredLessons(lessons)
    .filter(({ status }) => status !== 'done')
    .reduce((sum, { minutes }) => sum + minutes, 0)

/** O que falta estudar: essenciais pendentes e qualquer aula já começada. */
export const queueOf = (data: StudyData, subjectId: string): Lesson[] =>
  lessonsOfSubject(data, subjectId).filter(
    (lesson) => lesson.status === 'doing' || (lesson.status === 'todo' && !lesson.optional),
  )

/** A aula em andamento estudada por último; sem nenhuma, a primeira da fila. */
export function currentLesson(data: StudyData): Lesson | undefined {
  const queue = sortedSubjects(data).flatMap((subject) => queueOf(data, subject.id))
  const started = queue
    .filter((lesson) => lesson.status === 'doing')
    .toSorted((a, b) => (b.lastStudiedAt ?? '').localeCompare(a.lastStudiedAt ?? ''))
  return started[0] ?? queue[0]
}

export const nextPosition = (records: { position: number }[]) =>
  Math.max(0, ...records.map((record) => record.position)) + 1
