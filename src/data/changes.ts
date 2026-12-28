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

/** Repete na tela o que o banco faz: apagar um tema leva junto etapas e aulas. */
export function withRemoved(data: StudyData, collection: Collection, id: string): StudyData {
  const next = { ...data, [collection]: data[collection].filter((record) => record.id !== id) }
  const stages = next.stages.filter((stage) => next.subjects.some((s) => s.id === stage.subjectId))
  const lessons = next.lessons.filter((lesson) => stages.some((s) => s.id === lesson.stageId))
  return { ...next, stages, lessons }
}
