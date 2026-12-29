import { Dialog } from '../components/Dialog'
import { RecordForm } from '../components/RecordForm'
import { useStudy } from '../data/StudyContext'
import { statusChange } from '../components/StatusPicker'
import { useTimer } from '../data/useTimer'
import { toDay } from '../domain/dates'

const MAX_MINUTES = 960

interface Props {
  fromTimer?: { minutes: number; forgotten: boolean }
  /** A aula em que o tempo entra, ao registrar à mão. */
  lessonId?: string
  onClose: () => void
}

export function SessionDialog({ fromTimer, lessonId: chosen, onClose }: Props) {
  const { data, insert, update } = useStudy()
  const timer = useTimer()
  const lessonId = fromTimer ? timer.lessonId : (chosen ?? null)
  const lesson = data.lessons.find(({ id }) => id === lessonId)
  const today = toDay(new Date())

  return (
    <Dialog title={fromTimer ? 'Salvar sessão' : 'Registrar tempo'} onClose={onClose}>
      <RecordForm
        extraAction={
          fromTimer && (
            <button
              type="button"
              className="quiet"
              onClick={() => {
                void timer.clear()
                onClose()
              }}
            >
              Descartar
            </button>
          )
        }
        onSubmit={async ({ minutes, day, done }) => {
          const saved = await insert('sessions', {
            id: crypto.randomUUID(),
            lessonId,
            bookId: fromTimer ? timer.bookId : null,
            studiedOn: day!,
            minutes: Number(minutes),
          })
          if (!saved) return 'Não foi salvo. Tente de novo.'
          if (lesson && done) void update('lessons', lesson.id, statusChange('done'))
          else if (chosen && lesson?.status === 'todo')
            void update('lessons', lesson.id, statusChange('doing'))
          if (fromTimer) await timer.clear()
          onClose()
        }}
      >
        {lesson && <p className="muted">{lesson.title}</p>}
        {fromTimer?.forgotten && (
          <p>O cronômetro passou de 3 horas. Confira os minutos antes de salvar.</p>
        )}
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
        {lesson && lesson.status !== 'done' && (
          <label className="check">
            <input name="done" type="checkbox" />
            Concluí esta aula
          </label>
        )}
      </RecordForm>
    </Dialog>
  )
}
