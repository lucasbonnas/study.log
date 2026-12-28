import { useState } from 'react'
import { useStudy } from '../data/StudyContext'
import { NoteDialog } from '../dialogs/NoteDialog'
import { NOTE_LABEL, noteOrigin, noteTitle } from '../domain/notes'
import type { Note } from '../domain/types'

export function NoteList({ notes }: { notes: Note[] }) {
  const { data } = useStudy()
  const [noteId, setNoteId] = useState<string | null>(null)
  const opened = data.notes.find(({ id }) => id === noteId)

  return (
    <>
      <ul className="list">
        {notes.map((note) => (
          <li key={note.id}>
            <button className="list-button" onClick={() => setNoteId(note.id)}>
              {noteTitle(note)}
              <small>
                {NOTE_LABEL[note.kind]}, {noteOrigin(data, note)}
              </small>
            </button>
          </li>
        ))}
      </ul>
      {opened && <NoteDialog note={opened} onClose={() => setNoteId(null)} />}
    </>
  )
}
