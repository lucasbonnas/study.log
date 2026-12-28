import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import type { StudyRepository } from './repository'
import { StudyContext } from './StudyContext'
import { createStudyStore } from './studyStore'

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
        !error && <p role="status">Carregando seus estudos…</p>
      )}
    </>
  )
}
