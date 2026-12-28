import { intensity, lastWeeks, totalMinutes, type DayActivity } from '../../domain/activity'
import { formatDay, formatMinutes, type Day } from '../../domain/dates'
import { plural } from '../../domain/labels'
import { currentStreak } from '../../domain/streak'

const WEEKS = 16

interface Props {
  activity: Map<Day, DayActivity>
  today: Day
  onOpenHistory: () => void
}

export function ActivityCard({ activity, today, onOpenHistory }: Props) {
  const days = lastWeeks(activity, today, WEEKS)
  const total = formatMinutes(totalMinutes(days))
  const streak = currentStreak(activity.keys(), today)

  return (
    <section className="card panel activity">
      <header className="row">
        <div>
          <h2>Atividade</h2>
          <p className="muted">
            {streak ? plural(streak, 'dia seguido', 'dias seguidos') : 'Estude hoje para começar'}
          </p>
        </div>
        <button className="quiet" onClick={onOpenHistory}>
          Sessões
        </button>
      </header>
      <div
        className="heatmap"
        role="img"
        aria-label={`${total} de estudo nas últimas ${WEEKS} semanas`}
      >
        {days.map((day) => (
          <i
            key={day.day}
            className={day.day > today ? 'future' : `level-${intensity(day)}`}
            title={`${formatDay(day.day)}: ${formatMinutes(day.minutes)}`}
          />
        ))}
      </div>
    </section>
  )
}
