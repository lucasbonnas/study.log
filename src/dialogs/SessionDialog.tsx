import { Dialog } from '../components/Dialog'
import { RecordForm } from '../components/RecordForm'
import { useStudy } from '../data/StudyContext'
import { useTimer } from '../data/useTimer'
import { toDay } from '../domain/dates'

const MAX_MINUTES = 960

interface Props {
  fromTimer?: { minutes: number }
  onClose: () => void
}

export function SessionDialog({ fromTimer, onClose }: Props) {
  const { insert } = useStudy()
  const timer = useTimer()
  const today = toDay(new Date())

  return (
    <Dialog title={fromTimer ? 'Salvar sessão' : 'Registrar tempo'} onClose={onClose}>
      <RecordForm
        onSubmit={async ({ minutes, day }) => {
          const saved = await insert('sessions', {
            id: crypto.randomUUID(),
            lessonId: fromTimer ? timer.lessonId : null,
            bookId: fromTimer ? timer.bookId : null,
            studiedOn: day!,
            minutes: Number(minutes),
          })
          if (!saved) return 'Não foi salvo. Tente de novo.'
          if (fromTimer) await timer.clear()
          onClose()
        }}
      >
        <label>
          Minutos estudados
          <input
            name="minutes"
            type="number"
            min={1}
            max={MAX_MINUTES}
            required
            defaultValue={Math.min(MAX_MINUTES, fromTimer?.minutes ?? 30)}
          />
        </label>
        <label>
          Dia
          <input name="day" type="date" max={today} required defaultValue={today} />
        </label>
      </RecordForm>
      {fromTimer && (
        <button
          onClick={() => {
            void timer.clear()
            onClose()
          }}
        >
          Descartar
        </button>
      )}
    </Dialog>
  )
}
