import type { StudyData } from '../domain/types'
import { withInserted, withRemoved, withRestored, withUpdated } from './changes'
import type { StudyRepository } from './repository'
import type { Study } from './StudyContext'

const LOAD_ERROR = 'Não consegui carregar seus estudos. Confira a conexão e tente de novo.'
const SAVE_ERROR = 'Não consegui salvar. Confira a conexão e tente de novo.'

/** Tempo até valer a pena buscar os dados de novo ao voltar para o app. */
const STALE = 2 * 60 * 1000

export interface StudyState {
  data: StudyData | null
  error: string | null
}

export type StudyStore = ReturnType<typeof createStudyStore>

/** Guarda os dados na memória, mostra cada mudança na hora e grava em segundo plano. */
export function createStudyStore(repository: StudyRepository) {
  let state: StudyState = { data: null, error: null }
  let queue: Promise<unknown> = Promise.resolve()
  let changes = 0
  let loadedAt = 0
  const listeners = new Set<() => void>()

  function set(changes: Partial<StudyState>) {
    state = { ...state, ...changes }
    listeners.forEach((listener) => listener())
  }
  const setError = (error: string | null) => set({ error })

  async function reload(): Promise<boolean> {
    try {
      set({ data: await repository.load(), error: null })
      loadedAt = Date.now()
      return true
    } catch {
      setError(LOAD_ERROR)
      return false
    }
  }

  /**
   * Busca o que mudou em outro aparelho. Se algo mudar aqui nesse meio-tempo, ou se a busca
   * falhar, fica com o que já está na tela.
   */
  async function refresh(): Promise<void> {
    if (!state.data || Date.now() - loadedAt < STALE) return
    let saved
    do {
      saved = queue
      await saved
    } while (saved !== queue)
    const before = changes
    try {
      const data = await repository.load()
      if (changes !== before) return
      set({ data })
      loadedAt = Date.now()
    } catch {
      // A próxima volta ao app tenta de novo.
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
    changes++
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
      changes++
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
      return commit(
        (current) => withRemoved(current, collection, id),
        () => repository.remove(collection, id),
        (current) => withRestored(before, current),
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
    refresh,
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
