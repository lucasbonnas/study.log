import { useState } from 'react'
import { Dialog } from '../components/Dialog'
import { Markdown } from '../components/Markdown'
import { useStudy } from '../data/StudyContext'
import { toDay } from '../domain/dates'
import { dueNotes, noteOrigin, noteTitle, reviewOf } from '../domain/notes'
import { answerReview } from '../domain/review'

export function ReviewDialog({ onClose }: { onClose: () => void }) {
  const { data, update } = useStudy()
  const [revealedId, setRevealedId] = useState<string | null>(null)
  const today = toDay(new Date())
  const due = dueNotes(data.notes, today)
  const note = due[0]

  if (!note) {
    return (
      <Dialog title="Revisão concluída" onClose={onClose}>
        <p>Nenhuma nota para revisar agora.</p>
        <button className="primary" onClick={onClose}>
          Concluir
        </button>
      </Dialog>
    )
  }

  function answer(remembered: boolean) {
    const { step, due } = answerReview(reviewOf(note!)!, remembered, today)
    void update('notes', note!.id, { reviewStep: step, reviewDue: due })
  }

  return (
    <Dialog title="Revisão" onClose={onClose}>
      <p className="muted">
        {due.length === 1 ? 'Última nota' : `Faltam ${due.length} notas`}, {noteOrigin(data, note)}
      </p>
      <h3 className="prompt">{noteTitle(note)}</h3>
      {revealedId === note.id ? (
        <>
          {note.quote && <blockquote>{note.quote}</blockquote>}
          <Markdown text={note.body} />
          <div className="columns">
            <button onClick={() => answer(false)}>Esqueci</button>
            <button className="primary" onClick={() => answer(true)}>
              Lembrei
            </button>
          </div>
        </>
      ) : (
        <>
          <p>Explique com suas palavras antes de olhar.</p>
          <button className="primary" onClick={() => setRevealedId(note.id)}>
            Mostrar nota
          </button>
        </>
      )}
    </Dialog>
  )
}
