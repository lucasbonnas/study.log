import type { Lesson, LessonStatus, Stage, Subject } from './types'

export interface Progress {
  done: number
  total: number
  percent: number
}

/** Opcionais não contam, a não ser que tudo seja opcional. */
export function requiredLessons(lessons: Lesson[]): Lesson[] {
  const required = lessons.filter((lesson) => !lesson.optional)
  return required.length ? required : lessons
}

function measure(lessons: Lesson[]): Progress {
  const done = lessons.filter((lesson) => lesson.status === 'done').length
  const total = lessons.length
  return { done, total, percent: total ? Math.round((done / total) * 100) : 0 }
}

export const stageProgress = (stage: Stage) => measure(requiredLessons(stage.lessons))

export const subjectProgress = (subject: Subject) =>
  measure(requiredLessons(subject.stages.flatMap((stage) => stage.lessons)))

/** A aula em andamento tem prioridade; depois, a primeira essencial pendente. */
export function nextLesson(subject: Subject): Lesson | undefined {
  const lessons = subject.stages.flatMap((stage) => stage.lessons)
  return (
    lessons.find((lesson) => lesson.status === 'doing') ??
    lessons.find((lesson) => !lesson.optional && lesson.status === 'todo')
  )
}

export const withLessonStatus = (
  subjects: Subject[],
  lessonId: string,
  status: LessonStatus,
): Subject[] =>
  subjects.map((subject) => ({
    ...subject,
    stages: subject.stages.map((stage) => ({
      ...stage,
      lessons: stage.lessons.map((lesson) =>
        lesson.id === lessonId ? { ...lesson, status } : lesson,
      ),
    })),
  }))
