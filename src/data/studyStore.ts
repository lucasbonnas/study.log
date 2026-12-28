import type { StudyData } from '../domain/types'
import { withInserted, withRemoved, withUpdated } from './changes'
import type { StudyRepository } from './repository'
import type { Study } from './StudyContext'

const LOAD_ERROR = 'Não consegui carregar seus estudos. Confira a conexão e tente de novo.'
const SAVE_ERROR = 'Não consegui salvar. Confira a conexão e tente de novo.'

export interface StudyState {
  data: StudyData | null
  error: string | null
}

export type StudyStore = ReturnType<typeof createStudyStore>

/** Guarda os dados na memória, mostra cada mudança na hora e grava em segundo plano. */
export function createStudyStore(repository: StudyRepository) {
  let state: StudyState = { data: null, error: null }
  let queue: Promise<unknown> = Promise.resolve()
  const listeners = new Set<() => void>()

  function set(changes: Partial<StudyState>) {
    state = { ...state, ...changes }
    listeners.forEach((listener) => listener())
  }
  const setError = (error: string | null) => set({ error })

  async function reload(): Promise<boolean> {
    try {
      set({ data: await repository.load(), error: null })
      return true
    } catch {
      setError(LOAD_ERROR)
      return false
    }
  }

  /**
   * Mostra a mudança na hora e grava uma por vez, na ordem em que aconteceram.
   * Se a gravação falhar, aplica `undo` sobre o estado atual, sem perder as outras mudanças.
   */
  async function commit(
    change: (data: StudyData) => StudyData,
    save: () => Promise<void>,
    undo: (data: StudyData) => StudyData,
  ): Promise<boolean> {
    set({ data: change(state.data!) })
    const saving = queue.then(save)
    queue = saving.catch(() => {})
    try {
      await saving
      return true
    } catch {
      set({ data: undo(state.data!), error: SAVE_ERROR })
      return false
    }
  }

  const actions: Omit<Study, 'data'> = {
    async importSubject(template) {
      try {
        await repository.importSubject(template)
      } catch {
        setError('Não consegui criar a trilha. Nada foi salvo; tente de novo.')
        return false
      }
      return reload()
    },
    insert: (collection, record) =>
      commit(
        (current) => withInserted(current, collection, record),
        () => repository.insert(collection, record),
        (current) => withRemoved(current, collection, record.id),
      ),
    update(collection, id, changes) {
      const before = state.data![collection].find((record) => record.id === id)
      if (!before) return Promise.resolve(false)
      const previous = Object.fromEntries(
        Object.keys(changes).map((key) => [key, before[key as keyof typeof before]]),
      ) as typeof changes
      return commit(
        (current) => withUpdated(current, collection, id, changes),
        () => repository.update(collection, id, changes),
        (current) => withUpdated(current, collection, id, previous),
      )
    },
    remove(collection, id) {
      const before = state.data!
      const restore = (current: StudyData): StudyData => {
        const missing = <T extends { id: string }>(old: T[], now: T[]) => [
          ...now,
          ...old.filter((record) => !now.some(({ id }) => id === record.id)),
        ]
        return {
          ...current,
          subjects: missing(before.subjects, current.subjects),
          stages: missing(before.stages, current.stages),
          lessons: missing(before.lessons, current.lessons),
          sessions: missing(before.sessions, current.sessions),
          notes: missing(before.notes, current.notes).map((note) => {
            const old = before.notes.find(({ id }) => id === note.id)
            return {
              ...note,
              subjectId: note.subjectId ?? old?.subjectId ?? null,
              lessonId: note.lessonId ?? old?.lessonId ?? null,
            }
          }),
        }
      }
      return commit(
        (current) => withRemoved(current, collection, id),
        () => repository.remove(collection, id),
        restore,
      )
    },
    saveSettings(changes) {
      const before = state.data!.settings
      return commit(
        (current) => ({ ...current, settings: { ...current.settings, ...changes } }),
        () => repository.saveSettings(changes),
        (current) => ({ ...current, settings: before }),
      )
    },
  }

  return {
    actions,
    reload,
    dismissError: () => setError(null),
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}
