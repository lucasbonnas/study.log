import { useState } from 'react'
import { Link } from 'react-router'
import { ConfirmButton } from '../components/ConfirmButton'
import { Dialog } from '../components/Dialog'
import { useStudy } from '../data/StudyContext'
import { historyByDay } from '../domain/activity'
import { addDays, formatDay, formatMinutes, toDay, type Day } from '../domain/dates'
import { SessionDialog } from './SessionDialog'

/** Dias mostrados por vez. */
const PAGE = 30

export function HistoryDialog({ onClose }: { onClose: () => void }) {
  const { data, remove } = useStudy()
  const [logging, setLogging] = useState(false)
  const [shown, setShown] = useState(PAGE)
  const days = historyByDay(data)
  const today = toDay(new Date())
  const dayName = (day: Day) =>
    day === today ? 'Hoje' : day === addDays(today, -1) ? 'Ontem' : formatDay(day)

  return (
    <Dialog title="Sessões de estudo" onClose={onClose}>
      <button className="primary" onClick={() => setLogging(true)}>
        Registrar tempo
      </button>
      {!days.length && <p className="muted">Nenhuma sessão ainda.</p>}
      {days.slice(0, shown).map(({ day, minutes, entries }) => (
        <section key={day} className="history-day">
          <h3>
            {dayName(day)}
            <span>{formatMinutes(minutes)}</span>
          </h3>
          <ul className="list">
            {entries.map((entry) => (
              <li key={entry.id} className="row">
                <span>
                  {entry.lessonId ? (
                    <Link to={`/trilhas/aula/${entry.lessonId}`} onClick={onClose}>
                      {entry.title}
                    </Link>
                  ) : (
                    entry.title
                  )}
                  <small>
                    {formatMinutes(entry.minutes)}
                    {!entry.sessionId && ', aula concluída sem cronômetro'}
                  </small>
                </span>
                {entry.sessionId && (
                  <ConfirmButton
                    label={`${formatMinutes(entry.minutes)} em ${formatDay(day)}`}
                    onConfirm={() => void remove('sessions', entry.sessionId!)}
                  />
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
      {days.length > shown && (
        <button onClick={() => setShown(shown + PAGE)}>Mostrar mais antigas</button>
      )}
      {logging && <SessionDialog onClose={() => setLogging(false)} />}
    </Dialog>
  )
}
