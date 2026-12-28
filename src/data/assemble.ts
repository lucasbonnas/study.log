import type { Lesson, LessonKind, LessonStatus, Subject } from '../domain/types'

export interface SubjectRow {
  id: string
  title: string
  goal: string
  color: string
}
export interface StageRow {
  id: string
  subject_id: string
  title: string
  goal: string
}
export interface LessonRow {
  id: string
  stage_id: string
  title: string
  kind: LessonKind
  status: LessonStatus
  optional: boolean
  minutes: number
  url: string | null
  slides_url: string | null
  source: string
  topics: string
  why: string
}

const toLesson = (row: LessonRow): Lesson => ({
  id: row.id,
  title: row.title,
  kind: row.kind,
  status: row.status,
  optional: row.optional,
  minutes: row.minutes,
  url: row.url ?? undefined,
  slidesUrl: row.slides_url ?? undefined,
  source: row.source,
  topics: row.topics,
  why: row.why,
})

/** Junta as três tabelas. As linhas já chegam do banco na ordem certa. */
export function assembleSubjects(
  subjects: SubjectRow[],
  stages: StageRow[],
  lessons: LessonRow[],
): Subject[] {
  const lessonsByStage = Map.groupBy(lessons, (lesson) => lesson.stage_id)
  const stagesBySubject = Map.groupBy(stages, (stage) => stage.subject_id)
  return subjects.map((subject) => ({
    ...subject,
    stages: (stagesBySubject.get(subject.id) ?? []).map(({ id, title, goal }) => ({
      id,
      title,
      goal,
      lessons: (lessonsByStage.get(id) ?? []).map(toLesson),
    })),
  }))
}
