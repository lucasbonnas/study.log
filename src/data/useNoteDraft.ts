import { useEffect, useRef, useState } from 'react'
import type { Note } from '../domain/types'
import { useStudy } from './StudyContext'

const IDLE = 1000

const newNote = (start: Partial<Note>): Note => {
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(),
    subjectId: null,
    lessonId: null,
    bookId: null,
    kind: 'note',
    title: '',
    body: '',
    quote: null,
    page: null,
    highlightRects: null,
    highlightColor: null,
    pinned: false,
    resolved: false,
    reviewStep: null,
    reviewDue: null,
    createdAt: now,
    updatedAt: now,
    ...start,
  }
}

/** Rascunho que se salva sozinho. Se a gravação falhar, o texto continua na tela. */
export function useNoteDraft(existing: Note | undefined, start: Partial<Note> = {}) {
  const { data, insert, update } = useStudy()
  const [draft, setDraft] = useState(() => existing ?? newNote(start))
  const [failed, setFailed] = useState(false)
  const pending = useRef<Promise<boolean>>(Promise.resolve(true))

  const stored = data.notes.find(({ id }) => id === draft.id)
  const empty = !stored && !draft.title.trim() && !draft.body.trim() && !draft.quote
  const changes = Object.fromEntries(
    Object.entries(draft).filter(([key, value]) => stored?.[key as keyof Note] !== value),
  ) as Partial<Note>
  const dirty = !empty && Object.keys(changes).length > 0

  function save(): Promise<boolean> {
    if (dirty) {
      pending.current = stored ? update('notes', draft.id, changes) : insert('notes', draft)
      void pending.current.then((saved) => setFailed(!saved))
    }
    return pending.current
  }

  const latestSave = useRef(save)
  const latestFailed = useRef(failed)
  useEffect(() => {
    latestSave.current = save
    latestFailed.current = failed
  })
  // Sair da página ou trocar de aba não espera a pausa. Depois de uma falha, sair é desistir.
  useEffect(() => {
    const saveNow = () => {
      if (!latestFailed.current) void latestSave.current()
    }
    const saveWhenHidden = () => {
      if (document.visibilityState === 'hidden') saveNow()
    }
    document.addEventListener('visibilitychange', saveWhenHidden)
    return () => {
      document.removeEventListener('visibilitychange', saveWhenHidden)
      saveNow()
    }
  }, [])
  // Depois de uma falha, espera a pessoa mudar algo ou fechar, em vez de insistir sozinho.
  useEffect(() => {
    if (!dirty || failed) return
    const timeout = setTimeout(() => void latestSave.current(), IDLE)
    return () => clearTimeout(timeout)
  }, [draft, dirty, failed])

  function change(next: Partial<Note>) {
    const wrote = 'title' in next || 'body' in next
    setFailed(false)
    setDraft({ ...draft, ...next, ...(wrote && { updatedAt: new Date().toISOString() }) })
  }

  return { draft, change, save, failed, dirty, isStored: Boolean(stored) }
}
