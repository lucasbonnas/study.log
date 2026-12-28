import { useState } from 'react'
import { Link } from 'react-router'
import { usePageTitle } from '../../components/usePageTitle'
import { themed } from '../../components/theme'
import { useStudy } from '../../data/StudyContext'
import { GoalDialog } from '../../dialogs/GoalDialog'
import { HistoryDialog } from '../../dialogs/HistoryDialog'
import { activityByDay, lastWeeks, totalMinutes } from '../../domain/activity'
import { toDay } from '../../domain/dates'
import { greeting } from '../../domain/greeting'
import { lessonDetails } from '../../domain/labels'
import { currentStreak } from '../../domain/streak'
import { currentLesson, queueOf, subjectOfLesson } from '../../domain/trails'
import { ActivityCard } from './ActivityCard'
import { CurrentLessonCard } from './CurrentLessonCard'
import { ReadingCard } from './ReadingCard'
import { ReviewCard } from './ReviewCard'
import { GoalCard } from './GoalCard'

interface Props {
  userName: string
  onSignOut: () => void
}

export function DashboardPage({ userName, onSignOut }: Props) {
  usePageTitle('Studylog')
  const { data } = useStudy()
  const [dialog, setDialog] = useState<'goal' | 'history' | null>(null)

  const now = new Date()
  const today = toDay(now)
  const activity = activityByDay(data)
  const twoWeeks = lastWeeks(activity, today, 2)
  const lastWeek = totalMinutes(twoWeeks.slice(0, 7))
  const week = twoWeeks.slice(7)
  const goal = data.settings.weeklyGoalMinutes

  const lesson = currentLesson(data)
  const subject = lesson && subjectOfLesson(data, lesson)
  const upNext = subject
    ? queueOf(data, subject.id)
        .filter(({ id }) => id !== lesson.id)
        .slice(0, 3)
    : []

  return (
    <div style={themed(subject?.color)}>
      <header className="page-header">
        <div>
          <h1>{greeting(userName, now.getHours())}</h1>
          <p className="muted">
            {now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
        </div>
        <button className="quiet" onClick={onSignOut}>
          Sair
        </button>
      </header>

      <div className="dashboard">
        {lesson && subject ? (
          <CurrentLessonCard lesson={lesson} subject={subject} />
        ) : (
          <section className="card current">
            <h2>{data.lessons.length ? 'Tudo concluído' : 'Crie sua primeira trilha'}</h2>
            <p>
              {data.lessons.length
                ? 'Você terminou o essencial de todos os temas.'
                : 'Comece por um modelo pronto ou monte a sua.'}
            </p>
            <div className="row start">
              <Link className="button light" to="/trilhas">
                Ir para Trilhas
              </Link>
            </div>
          </section>
        )}
        <GoalCard week={week} goal={goal} today={today} onEdit={() => setDialog('goal')} />
        <div className="today">
          <ReviewCard today={today} />
          <section className="card panel">
            <h2>Depois dessa</h2>
            {!upNext.length && <p className="muted">Nada na fila.</p>}
            <ul className="list">
              {upNext.map((item) => (
                <li key={item.id}>
                  <Link className="list-button" to={`/trilhas/aula/${item.id}`}>
                    {item.title}
                    <small>{lessonDetails(item)}</small>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <ReadingCard />
        </div>
        <ActivityCard
          activity={activity}
          today={today}
          streak={currentStreak(activity.keys(), today)}
          lastWeek={lastWeek}
          onOpenHistory={() => setDialog('history')}
        />
      </div>

      {dialog === 'goal' && <GoalDialog onClose={() => setDialog(null)} />}
      {dialog === 'history' && <HistoryDialog onClose={() => setDialog(null)} />}
    </div>
  )
}
