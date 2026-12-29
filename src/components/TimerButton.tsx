import { useEffect, useState } from 'react'
import { useStudy } from '../data/StudyContext'
import { useTimer } from '../data/useTimer'
import { SessionDialog } from '../dialogs/SessionDialog'
import { FORGOTTEN_AFTER } from '../domain/timer'
import { Icon } from './Icon'

const clock = (seconds: number) => {
  const pad = (n: number) => String(n).padStart(2, '0')
  const hours = Math.floor(seconds / 3600)
  return `${hours ? `${hours}:` : ''}${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`
}

export function TimerButton() {
  const { data } = useStudy()
  const timer = useTimer()
  const [now, setNow] = useState(() => Date.now())
  const [stopping, setStopping] = useState(false)
  const running = Boolean(timer.startedAt) && !timer.paused

  useEffect(() => {
    if (!running) return
    const interval = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(interval)
  }, [running])

  if (!timer.startedAt) return null
  const studying =
    data.lessons.find(({ id }) => id === timer.lessonId)?.title ??
    data.books.find(({ id }) => id === timer.bookId)?.title
  const seconds = timer.elapsed(now)
  const forgotten = running && seconds > FORGOTTEN_AFTER

  return (
    <div className={`timer ${timer.paused ? 'paused' : ''} ${forgotten ? 'forgotten' : ''}`}>
      <button className="timer-stop" onClick={() => setStopping(true)}>
        <span>
          Parar <strong>{clock(seconds)}</strong>
        </span>
        <small>{forgotten ? 'Ainda está estudando?' : timer.paused ? 'Em pausa' : studying}</small>
      </button>
      <button
        className="icon-button"
        aria-label={timer.paused ? 'Continuar' : 'Pausar'}
        title={timer.paused ? 'Continuar' : 'Pausar'}
        onClick={() => {
          setNow(Date.now())
          void (timer.paused ? timer.resume() : timer.pause())
        }}
      >
        <Icon name={timer.paused ? 'play' : 'pause'} />
      </button>
      {stopping && (
        <SessionDialog
          fromTimer={{ minutes: Math.max(1, Math.round(seconds / 60)), forgotten }}
          onClose={() => setStopping(false)}
        />
      )}
    </div>
  )
}
