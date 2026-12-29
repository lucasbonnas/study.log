import type { Collection, RecordOf, StudyData } from '../domain/types'

export const withInserted = <C extends Collection>(
  data: StudyData,
  collection: C,
  record: RecordOf<C>,
): StudyData => ({ ...data, [collection]: [...data[collection], record] })

export const withUpdated = <C extends Collection>(
  data: StudyData,
  collection: C,
  id: string,
  changes: Partial<RecordOf<C>>,
): StudyData => ({
  ...data,
  [collection]: data[collection].map((record) =>
    record.id === id ? { ...record, ...changes } : record,
  ),
})

/**
 * Repete na tela o que o banco faz: apagar um tema leva junto etapas e aulas,
 * mas as notas ficam, só sem o vínculo.
 */
export function withRemoved(data: StudyData, collection: Collection, id: string): StudyData {
  const next = { ...data, [collection]: data[collection].filter((record) => record.id !== id) }
  const stages = next.stages.filter((stage) => next.subjects.some((s) => s.id === stage.subjectId))
  const lessons = next.lessons.filter((lesson) => stages.some((s) => s.id === lesson.stageId))
  const linked = (records: { id: string }[], id: string | null) =>
    records.some((record) => record.id === id) ? id : null
  const lessonId = (id: string | null) => linked(lessons, id)
  const bookId = (id: string | null) => linked(next.books, id)
  const subjectId = (id: string | null) => linked(next.subjects, id)
  return {
    ...next,
    stages,
    lessons,
    books: next.books.map((book) => ({ ...book, subjectId: subjectId(book.subjectId) })),
    notes: next.notes.map((note) => ({
      ...note,
      subjectId: subjectId(note.subjectId),
      lessonId: lessonId(note.lessonId),
      bookId: bookId(note.bookId),
    })),
    sessions: next.sessions.map((session) => ({
      ...session,
      lessonId: lessonId(session.lessonId),
      bookId: bookId(session.bookId),
    })),
    settings: {
      ...next.settings,
      focusSubjectId: subjectId(next.settings.focusSubjectId),
      timerLessonId: lessonId(next.settings.timerLessonId),
      timerBookId: bookId(next.settings.timerBookId),
    },
  }
}

const LINKS = ['subjectId', 'lessonId', 'bookId', 'timerLessonId', 'timerBookId', 'focusSubjectId']

/** Devolve os vínculos que a exclusão tinha soltado. */
const relinked = <T extends object>(before: T | undefined, now: T): T =>
  Object.fromEntries(
    Object.entries(now).map(([key, value]) => [
      key,
      LINKS.includes(key) ? (value ?? before?.[key as keyof T] ?? null) : value,
    ]),
  ) as T

/** Desfaz uma exclusão que o banco recusou, sem perder o que mudou nesse meio-tempo. */
export function withRestored(before: StudyData, current: StudyData): StudyData {
  const restored = <T extends { id: string }>(old: T[], now: T[]): T[] => [
    ...now.map((record) =>
      relinked(
        old.find(({ id }) => id === record.id),
        record,
      ),
    ),
    ...old.filter(({ id }) => !now.some((record) => record.id === id)),
  ]
  return {
    subjects: restored(before.subjects, current.subjects),
    stages: restored(before.stages, current.stages),
    lessons: restored(before.lessons, current.lessons),
    sessions: restored(before.sessions, current.sessions),
    notes: restored(before.notes, current.notes),
    books: restored(before.books, current.books),
    settings: relinked(before.settings, current.settings),
  }
}
