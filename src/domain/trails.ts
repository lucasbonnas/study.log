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

/** O tempo registrado na aula, pelo cronômetro ou à mão. */
export const studiedMinutes = (data: StudyData, lessonId: string): number =>
  data.sessions
    .filter((session) => session.lessonId === lessonId)
    .reduce((sum, { minutes }) => sum + minutes, 0)

/** O que falta do essencial, descontado o que já foi estudado das aulas em andamento. */
export const remainingMinutes = (data: StudyData, lessons: Lesson[]): number =>
  requiredLessons(lessons)
    .filter(({ status }) => status !== 'done')
    .reduce((sum, { id, minutes }) => sum + Math.max(0, minutes - studiedMinutes(data, id)), 0)

/** O que falta estudar: essenciais pendentes e qualquer aula já começada. */
export const queueOf = (data: StudyData, subjectId: string): Lesson[] =>
  lessonsOfSubject(data, subjectId).filter(
    (lesson) => lesson.status === 'doing' || (lesson.status === 'todo' && !lesson.optional),
  )

/** As trilhas que ainda têm o que estudar. */
export const openSubjects = (data: StudyData): Subject[] =>
  sortedSubjects(data).filter(({ id }) => queueOf(data, id).length)

/**
 * Na trilha em foco, a aula em andamento estudada por último; sem nenhuma, a primeira da fila.
 * Sem foco, ou com a trilha em foco concluída, vale o mesmo para todas as trilhas.
 */
export function currentLesson(data: StudyData): Lesson | undefined {
  const open = openSubjects(data)
  const focused = open.filter(({ id }) => id === data.settings.focusSubjectId)
  const queue = (focused.length ? focused : open).flatMap(({ id }) => queueOf(data, id))
  const started = queue
    .filter((lesson) => lesson.status === 'doing')
    .toSorted((a, b) => (b.lastStudiedAt ?? '').localeCompare(a.lastStudiedAt ?? ''))
  return started[0] ?? queue[0]
}

export const nextPosition = (records: { position: number }[]) =>
  Math.max(0, ...records.map((record) => record.position)) + 1
