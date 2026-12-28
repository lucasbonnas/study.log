import { useEffect, useState } from 'react'
import { useTimer } from '../data/useTimer'
import { SessionDialog } from '../dialogs/SessionDialog'

const clock = (seconds: number) => {
  const pad = (n: number) => String(n).padStart(2, '0')
  const hours = Math.floor(seconds / 3600)
  return `${hours ? `${hours}:` : ''}${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`
}

export function TimerButton() {
  const timer = useTimer()
  const [now, setNow] = useState(() => Date.now())
  const [stopping, setStopping] = useState(false)

  useEffect(() => {
    if (!timer.startedAt) return
    const interval = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(interval)
  }, [timer.startedAt])

  if (!timer.startedAt) return null
  const seconds = Math.max(0, Math.floor((now - Date.parse(timer.startedAt)) / 1000))

  return (
    <>
      <button className="timer" onClick={() => setStopping(true)}>
        Parar {clock(seconds)}
      </button>
      {stopping && (
        <SessionDialog
          fromTimer={{ minutes: Math.max(1, Math.round(seconds / 60)) }}
          onClose={() => setStopping(false)}
        />
      )}
    </>
  )
}
