import { useState } from 'react'
import { NoteList } from '../../components/NoteList'
import { useStudy } from '../../data/StudyContext'
import { NoteDialog } from '../../dialogs/NoteDialog'
import { newestFirst } from '../../domain/notes'

export function NotesCard({ subjectId }: { subjectId: string | undefined }) {
  const { data } = useStudy()
  const [writing, setWriting] = useState(false)

  return (
    <section className="card panel recent-notes">
      <header className="row">
        <h2>Notas recentes</h2>
        <button className="quiet" onClick={() => setWriting(true)}>
          Nova nota
        </button>
      </header>
      {!data.notes.length && <p className="muted">O que você escrever nas aulas aparece aqui.</p>}
      <NoteList notes={newestFirst(data.notes).slice(0, 4)} />
      {writing && <NoteDialog start={{ subjectId }} onClose={() => setWriting(false)} />}
    </section>
  )
}
