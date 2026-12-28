import { assembleSubjects, type LessonRow, type StageRow, type SubjectRow } from './assemble'
import type { NeonClient } from './neon'
import type { StudyRepository } from './repository'

const PAGE = 500

interface Result {
  data: unknown
  error: { message: string } | null
}

function unwrap<T>({ data, error }: Result): T {
  if (error) throw new Error(error.message)
  return data as T
}

export function neonRepository(client: NeonClient): StudyRepository {
  /** Lê em páginas, para não perder linhas se a API limitar o tamanho da resposta. */
  async function readAll<T>(table: string, columns: string): Promise<T[]> {
    const rows: T[] = []
    for (;;) {
      const page = unwrap<T[]>(
        await client
          .from(table)
          .select(columns)
          .order('position')
          .order('id')
          .range(rows.length, rows.length + PAGE - 1),
      )
      rows.push(...page)
      if (page.length < PAGE) return rows
    }
  }

  return {
    async loadSubjects() {
      const [subjects, stages, lessons] = await Promise.all([
        readAll<SubjectRow>('subjects', 'id,title,goal,color'),
        readAll<StageRow>('stages', 'id,subject_id,title,goal'),
        readAll<LessonRow>(
          'lessons',
          'id,stage_id,title,kind,status,optional,minutes,url,slides_url,source,topics,why',
        ),
      ])
      return assembleSubjects(subjects, stages, lessons)
    },

    async importSubject(template) {
      unwrap(await client.rpc('import_subject', { payload: template }))
    },

    async setLessonStatus(lessonId, status, today) {
      const rows = unwrap<unknown[]>(
        await client
          .from('lessons')
          .update({ status, completed_on: status === 'done' ? today : null })
          .eq('id', lessonId)
          .select('id'),
      )
      if (!rows.length) throw new Error('Aula não encontrada')
    },
  }
}
