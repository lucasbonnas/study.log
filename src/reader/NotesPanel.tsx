import { NOTE_LABEL, noteTitle } from '../domain/notes'
import type { Note } from '../domain/types'

interface Props {
  notes: Note[]
  page: number
  onWrite: () => void
  onOpen: (note: Note) => void
  onGo: (page: number) => void
}

export function NotesPanel({ notes, page, onWrite, onOpen, onGo }: Props) {
  const ordered = notes.toSorted(
    (a, b) => (a.page ?? 0) - (b.page ?? 0) || a.createdAt.localeCompare(b.createdAt),
  )
  return (
    <>
      <button onClick={onWrite}>Escrever na página {page}</button>
      {!notes.length && (
        <p className="muted">Selecione um trecho do PDF para destacar ou escreva uma nota.</p>
      )}
      <ul className="list">
        {ordered.map((note) => (
          <li key={note.id} className="row">
            <button
              className={`list-button ${note.highlightRects ? `marked ${note.highlightColor ?? 'yellow'}` : ''}`}
              onClick={() => onOpen(note)}
            >
              {noteTitle(note)}
              <small>{NOTE_LABEL[note.kind]}</small>
            </button>
            {note.page && (
              <button className="quiet page-link" onClick={() => onGo(note.page!)}>
                p. {note.page}
              </button>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}
