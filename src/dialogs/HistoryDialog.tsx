import { useState } from 'react'
import { ConfirmButton } from '../components/ConfirmButton'
import { Dialog } from '../components/Dialog'
import { useStudy } from '../data/StudyContext'
import { formatDay, formatMinutes } from '../domain/dates'
import { SessionDialog } from './SessionDialog'

const PAGE = 60

export function HistoryDialog({ onClose }: { onClose: () => void }) {
  const { data, remove } = useStudy()
  const [logging, setLogging] = useState(false)
  const [shown, setShown] = useState(PAGE)
  const sessions = data.sessions.toSorted((a, b) => b.studiedOn.localeCompare(a.studiedOn))

  return (
    <Dialog title="Sessões de estudo" onClose={onClose}>
      <button className="primary" onClick={() => setLogging(true)}>
        Registrar tempo
      </button>
      {!sessions.length && <p className="muted">Nenhuma sessão ainda.</p>}
      <ul className="list">
        {sessions.slice(0, shown).map((session) => (
          <li key={session.id} className="row">
            <span>
              {formatMinutes(session.minutes)}
              <small>
                {formatDay(session.studiedOn)},{' '}
                {data.lessons.find(({ id }) => id === session.lessonId)?.title ??
                  data.books.find(({ id }) => id === session.bookId)?.title ??
                  'estudo livre'}
              </small>
            </span>
            <ConfirmButton
              label={`${formatMinutes(session.minutes)} em ${formatDay(session.studiedOn)}`}
              onConfirm={() => void remove('sessions', session.id)}
            />
          </li>
        ))}
      </ul>
      {sessions.length > shown && (
        <button onClick={() => setShown(shown + PAGE)}>Mostrar mais antigas</button>
      )}
      {logging && <SessionDialog onClose={() => setLogging(false)} />}
    </Dialog>
  )
}
