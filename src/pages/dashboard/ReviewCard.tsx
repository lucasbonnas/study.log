import { useState } from 'react'
import { NoteList } from '../../components/NoteList'
import { useStudy } from '../../data/StudyContext'
import { ReviewDialog } from '../../dialogs/ReviewDialog'
import { formatDay, type Day } from '../../domain/dates'
import { plural } from '../../domain/labels'
import { dueNotes, openQuestions } from '../../domain/notes'

function reviewMessage(due: number, next: Day | undefined): string {
  if (due) return `${plural(due, 'nota', 'notas')} para hoje`
  if (next) return `Em dia. A próxima é em ${formatDay(next)}.`
  return 'Escreva um resumo e ele volta aqui amanhã.'
}

export function ReviewCard({ today }: { today: Day }) {
  const { data } = useStudy()
  const [reviewing, setReviewing] = useState(false)
  const due = dueNotes(data.notes, today).length
  const next = data.notes.flatMap(({ reviewDue }) => reviewDue ?? []).toSorted()[0]
  const questions = openQuestions(data.notes)

  return (
    <section className="card panel review">
      <header className="row">
        <div>
          <h2>Revisão</h2>
          <p className="muted">{reviewMessage(due, next)}</p>
        </div>
        {due > 0 && (
          <button className="primary" onClick={() => setReviewing(true)}>
            Revisar
          </button>
        )}
      </header>
      {questions.length > 0 && (
        <div className="questions">
          <h3>{plural(questions.length, 'dúvida em aberto', 'dúvidas em aberto')}</h3>
          <NoteList notes={questions.slice(0, 2)} showOrigin={false} />
        </div>
      )}
      {reviewing && <ReviewDialog onClose={() => setReviewing(false)} />}
    </section>
  )
}
