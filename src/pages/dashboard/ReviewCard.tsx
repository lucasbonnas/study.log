import { useState } from 'react'
import { NoteList } from '../../components/NoteList'
import { useStudy } from '../../data/StudyContext'
import { ReviewDialog } from '../../dialogs/ReviewDialog'
import { formatDay, type Day } from '../../domain/dates'
import { dueNotes, openQuestions } from '../../domain/notes'

export function ReviewCard({ today }: { today: Day }) {
  const { data } = useStudy()
  const [reviewing, setReviewing] = useState(false)
  const due = dueNotes(data.notes, today).length
  const next = data.notes.flatMap(({ reviewDue }) => reviewDue ?? []).toSorted()[0]
  const questions = openQuestions(data.notes)

  return (
    <section className="card panel">
      <h2>Revisão</h2>
      {due > 0 ? (
        <div className="row">
          <p className="muted">
            {due === 1 ? '1 nota para revisar hoje' : `${due} notas para revisar hoje`}
          </p>
          <button className="primary" onClick={() => setReviewing(true)}>
            Revisar
          </button>
        </div>
      ) : (
        <p className="muted">
          {next
            ? `Em dia. A próxima é em ${formatDay(next)}.`
            : 'Escreva um resumo e ele volta aqui amanhã para revisar.'}
        </p>
      )}
      {questions.length > 0 && (
        <>
          <h3>{questions.length === 1 ? 'Dúvida em aberto' : 'Dúvidas em aberto'}</h3>
          <NoteList notes={questions.slice(0, 3)} />
        </>
      )}
      {reviewing && <ReviewDialog onClose={() => setReviewing(false)} />}
    </section>
  )
}
