import { intensity, lastWeeks, totalMinutes, type DayActivity } from '../../domain/activity'
import { formatDay, formatMinutes, type Day } from '../../domain/dates'

const WEEKS = 20

interface Props {
  activity: Map<Day, DayActivity>
  today: Day
  onOpenHistory: () => void
}

export function ActivityCard({ activity, today, onOpenHistory }: Props) {
  const days = lastWeeks(activity, today, WEEKS)
  const total = totalMinutes(days)

  return (
    <section className="card panel activity">
      <header className="row">
        <h2>Atividade</h2>
        <button className="quiet" onClick={onOpenHistory}>
          Sessões
        </button>
      </header>
      <div
        className="heatmap"
        role="img"
        aria-label={`${formatMinutes(total)} de estudo nas últimas ${WEEKS} semanas`}
      >
        {days.map((day) => (
          <i
            key={day.day}
            className={day.day > today ? 'future' : `level-${intensity(day)}`}
            title={`${formatDay(day.day)}: ${formatMinutes(day.minutes)}`}
          />
        ))}
      </div>
      <p className="muted">
        {total
          ? `${formatMinutes(total)} nas últimas ${WEEKS} semanas`
          : 'Cada quadrado é um dia. O primeiro pode ser hoje.'}
      </p>
    </section>
  )
}
