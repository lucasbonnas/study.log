import type { Day } from './dates'
import { groupBySubject, toMarkdown } from './notes'
import type { StudyData } from './types'

/** Tudo o que o app guarda, menos os PDFs. */
export const backupJson = (data: StudyData, now: Date): string =>
  JSON.stringify({ app: 'study.log', version: 1, exportedAt: now.toISOString(), ...data }, null, 2)

/** As notas e os resumos por tema, para ler em qualquer editor. */
export const backupNotes = (data: StudyData): string =>
  toMarkdown(
    data,
    groupBySubject(data, data.notes).flatMap(({ notes }) => notes),
  )

export const backupName = (day: Day, extension: 'json' | 'md') => `studylog-${day}.${extension}`
