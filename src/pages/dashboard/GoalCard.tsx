import { dailyPace, totalMinutes, type DayActivity } from '../../domain/activity'
import { formatMinutes, type Day } from '../../domain/dates'

const WEEKDAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
const RADIUS = 66
const LENGTH = 2 * Math.PI * RADIUS

interface Props {
  week: DayActivity[]
  goal: number
  today: Day
  onEdit: () => void
}

export function GoalCard({ week, goal, today, onEdit }: Props) {
  const studied = totalMinutes(week)
  const remaining = goal - studied
  const filled = Math.min(1, studied / goal) * LENGTH

  return (
    <section className="card panel goal">
      <header className="row">
        <h2>Meta da semana</h2>
        <button className="quiet" onClick={onEdit}>
          Mudar
        </button>
      </header>
      <div className="ring">
        <svg viewBox="0 0 150 150" aria-hidden="true">
          <circle cx="75" cy="75" r={RADIUS} />
          {filled > 0 && (
            <circle cx="75" cy="75" r={RADIUS} strokeDasharray={`${filled} ${LENGTH}`} />
          )}
        </svg>
        <p>
          <strong>{formatMinutes(studied)}</strong> de {formatMinutes(goal)}
        </p>
      </div>
      <p className="muted goal-pace">
        {remaining > 0
          ? `Faltam ${formatMinutes(remaining)}, ${formatMinutes(dailyPace(remaining, today))} por dia`
          : 'Meta cumprida'}
      </p>
      <ol className="weekdays">
        {week.map(({ day, minutes, completed }, index) => (
          <li
            key={day}
            className={minutes || completed ? 'active' : ''}
            aria-current={day === today ? 'date' : undefined}
            aria-label={`${WEEKDAYS[index]}: ${formatMinutes(minutes)}`}
          >
            <i />
            {WEEKDAYS[index]}
          </li>
        ))}
      </ol>
    </section>
  )
}
