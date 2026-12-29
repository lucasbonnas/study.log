import type { Collection, RecordOf, Settings } from '../domain/types'
import { fromRow, toRow } from './casing'
import type { NeonClient } from './neon'
import type { StudyRepository } from './repository'

const PAGE = 500

const TABLES: Record<Collection, string> = {
  subjects: 'subjects',
  stages: 'stages',
  lessons: 'lessons',
  sessions: 'study_sessions',
  notes: 'notes',
  books: 'books',
}

export const DEFAULT_SETTINGS: Settings = {
  weeklyGoalMinutes: 300,
  focusSubjectId: null,
  timerStartedAt: null,
  timerPausedAt: null,
  timerLessonId: null,
  timerBookId: null,
}

interface Result {
  data: unknown
  error: { message: string } | null
}

function unwrap({ data, error }: Result): Record<string, unknown>[] {
  if (error) throw new Error(error.message)
  return (data ?? []) as Record<string, unknown>[]
}

export function neonRepository(client: NeonClient): StudyRepository {
  /** Lê em páginas, para não perder linhas se a API limitar o tamanho da resposta. */
  async function readAll<C extends Collection>(collection: C): Promise<RecordOf<C>[]> {
    const records: RecordOf<C>[] = []
    for (;;) {
      const page = unwrap(
        await client
          .from(TABLES[collection])
          .select('*')
          .order('id')
          .range(records.length, records.length + PAGE - 1),
      )
      records.push(...page.map((row) => fromRow<RecordOf<C>>(row)))
      if (page.length < PAGE) return records
    }
  }

  return {
    async load() {
      const [subjects, stages, lessons, sessions, notes, books, settings] = await Promise.all([
        readAll('subjects'),
        readAll('stages'),
        readAll('lessons'),
        readAll('sessions'),
        readAll('notes'),
        readAll('books'),
        client.from('settings').select('*').then(unwrap),
      ])
      return {
        subjects,
        stages,
        lessons,
        sessions,
        notes,
        books,
        settings: settings[0] ? fromRow<Settings>(settings[0]) : DEFAULT_SETTINGS,
      }
    },

    async importSubject(template) {
      unwrap(await client.rpc('import_subject', { payload: template }))
    },

    async insert(collection, record) {
      unwrap(await client.from(TABLES[collection]).insert(toRow(record)))
    },

    async update(collection, id, changes) {
      const rows = unwrap(
        await client.from(TABLES[collection]).update(toRow(changes)).eq('id', id).select('id'),
      )
      if (!rows.length) throw new Error('Registro não encontrado')
    },

    async remove(collection, id) {
      unwrap(await client.from(TABLES[collection]).delete().eq('id', id))
    },

    async saveSettings(changes) {
      const row = toRow(changes)
      // A API exige um filtro. As regras de acesso já limitam à linha da própria pessoa.
      const rows = unwrap(
        await client
          .from('settings')
          .update(row)
          .not('user_id', 'is', null)
          .select('weekly_goal_minutes'),
      )
      if (!rows.length) unwrap(await client.from('settings').insert(row))
    },
  }
}
