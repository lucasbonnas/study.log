import { intensity, lastWeeks, totalMinutes, type DayActivity } from '../../domain/activity'
import { plural } from '../../domain/labels'
import { formatDay, formatMinutes, type Day } from '../../domain/dates'

const WEEKS = 20

interface Props {
  activity: Map<Day, DayActivity>
  today: Day
  streak: number
  lastWeek: number
  onOpenHistory: () => void
}

export function ActivityCard({ activity, today, streak, lastWeek, onOpenHistory }: Props) {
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
      <div className="activity-body">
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
        {total ? (
          <dl className="numbers">
            <div>
              <dt>em sequência</dt>
              <dd>{plural(streak, 'dia', 'dias')}</dd>
            </div>
            <div>
              <dt>na semana passada</dt>
              <dd>{formatMinutes(lastWeek)}</dd>
            </div>
            <div>
              <dt>em {WEEKS} semanas</dt>
              <dd>{formatMinutes(total)}</dd>
            </div>
          </dl>
        ) : (
          <p className="muted">
            Cada quadrado é um dia. Cronometre uma aula para preencher o primeiro.
          </p>
        )}
      </div>
    </section>
  )
}
