import { createContext, useContext } from 'react'
import type { Template } from '../content/templates'
import type { Collection, RecordOf, Settings, StudyData } from '../domain/types'

/** Toda ação devolve se foi salva. Quando não foi, a tela volta ao que era e mostra um aviso. */
export interface Study {
  data: StudyData
  importSubject: (template: Template) => Promise<boolean>
  insert: <C extends Collection>(collection: C, record: RecordOf<C>) => Promise<boolean>
  update: <C extends Collection>(
    collection: C,
    id: string,
    changes: Partial<RecordOf<C>>,
  ) => Promise<boolean>
  remove: (collection: Collection, id: string) => Promise<boolean>
  saveSettings: (changes: Partial<Settings>) => Promise<boolean>
}

export const StudyContext = createContext<Study | null>(null)

export function useStudy(): Study {
  const study = useContext(StudyContext)
  if (!study) throw new Error('useStudy precisa estar dentro de StudyProvider')
  return study
}
