import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Splash } from '../components/Splash'
import type { StudyRepository } from './repository'
import { StudyContext } from './StudyContext'
import { createStudyStore } from './studyStore'

/** Enquanto há uma janela aberta ou um texto começado, os dados não são trocados por baixo. */
const EDITING =
  'dialog[open], .note-fields input:not(:placeholder-shown), .note-fields textarea:not(:placeholder-shown)'

interface Props {
  repository: StudyRepository
  children: ReactNode
}

export function StudyProvider({ repository, children }: Props) {
  const [store] = useState(() => createStudyStore(repository))
  const { data, error } = useSyncExternalStore(store.subscribe, store.getState)
  const study = useMemo(() => (data ? { data, ...store.actions } : null), [data, store])

  useEffect(() => {
    void store.reload()
  }, [store])

  useEffect(() => {
    const refresh = () => {
      const writing = document.querySelector(EDITING)
      if (document.visibilityState === 'visible' && !writing) void store.refresh()
    }
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [store])

  return (
    <>
      {error && (
        <div role="alert" className="card notice">
          <p>{error}</p>
          {data ? (
            <button onClick={store.dismissError}>Entendi</button>
          ) : (
            <button onClick={() => void store.reload()}>Tentar de novo</button>
          )}
        </div>
      )}
      {study ? (
        <StudyContext value={study}>{children}</StudyContext>
      ) : (
        !error && <Splash text="Carregando seus estudos…" />
      )}
    </>
  )
}
