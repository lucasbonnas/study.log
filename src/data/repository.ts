import type { Template } from '../content/templates'
import type { Collection, RecordOf, Settings, StudyData } from '../domain/types'

/** O que as telas precisam do banco. Os testes usam uma versão em memória. */
export interface StudyRepository {
  load(): Promise<StudyData>
  importSubject(template: Template): Promise<void>
  insert<C extends Collection>(collection: C, record: RecordOf<C>): Promise<void>
  update<C extends Collection>(
    collection: C,
    id: string,
    changes: Partial<RecordOf<C>>,
  ): Promise<void>
  remove(collection: Collection, id: string): Promise<void>
  saveSettings(changes: Partial<Settings>): Promise<void>
}
