import { useState } from 'react'
import { Dialog } from '../components/Dialog'
import { useStudy } from '../data/StudyContext'
import { formatDay, formatMinutes } from '../domain/dates'
import { SessionDialog } from './SessionDialog'

export function HistoryDialog({ onClose }: { onClose: () => void }) {
  const { data, remove } = useStudy()
  const [logging, setLogging] = useState(false)
  const sessions = data.sessions.toSorted((a, b) => b.studiedOn.localeCompare(a.studiedOn))

  return (
    <Dialog title="Sessões de estudo" onClose={onClose}>
      <button className="primary" onClick={() => setLogging(true)}>
        Registrar tempo
      </button>
      {!sessions.length && <p className="muted">Nenhuma sessão ainda.</p>}
      <ul className="list">
        {sessions.slice(0, 60).map((session) => (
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
            <button className="danger" onClick={() => void remove('sessions', session.id)}>
              Excluir
            </button>
          </li>
        ))}
      </ul>
      {logging && <SessionDialog onClose={() => setLogging(false)} />}
    </Dialog>
  )
}
