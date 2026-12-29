import { useState } from 'react'
import { Link } from 'react-router'
import { Icon } from '../../components/Icon'
import { usePageTitle } from '../../components/usePageTitle'
import { themed } from '../../components/theme'
import { useStudy } from '../../data/StudyContext'
import { AccountDialog } from '../../dialogs/AccountDialog'
import { GoalDialog } from '../../dialogs/GoalDialog'
import { HistoryDialog } from '../../dialogs/HistoryDialog'
import { activityByDay, lastWeeks } from '../../domain/activity'
import { toDay } from '../../domain/dates'
import { greeting } from '../../domain/greeting'
import { currentLesson, queueOf, subjectOfLesson } from '../../domain/trails'
import { ActivityCard } from './ActivityCard'
import { CurrentLessonCard } from './CurrentLessonCard'
import { GoalCard } from './GoalCard'
import { ReadingCard } from './ReadingCard'
import { ReviewCard } from './ReviewCard'
import { UpNextCard } from './UpNextCard'

interface Props {
  userName: string
  onSignOut: () => void
  onSearch: () => void
}

export function DashboardPage({ userName, onSignOut, onSearch }: Props) {
  usePageTitle('study.log')
  const { data } = useStudy()
  const [dialog, setDialog] = useState<'goal' | 'history' | 'account' | null>(null)

  const now = new Date()
  const today = toDay(now)
  const activity = activityByDay(data)

  const lesson = currentLesson(data)
  const subject = lesson && subjectOfLesson(data, lesson)
  const upNext = subject
    ? queueOf(data, subject.id)
        .filter(({ id }) => id !== lesson.id)
        .slice(0, 3)
    : []

  return (
    <div className="dashboard-page" style={themed(subject?.color)}>
      <header className="page-header">
        <div>
          <h1>{greeting(userName, now.getHours())}</h1>
          <p className="muted">
            {now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
        </div>
        <div className="header-actions only-mobile">
          <button className="icon-button" aria-label="Buscar" title="Buscar" onClick={onSearch}>
            <Icon name="search" />
          </button>
          <button
            className="avatar"
            aria-label="Sua conta"
            title="Sua conta"
            onClick={() => setDialog('account')}
          >
            {userName.slice(0, 1).toUpperCase()}
          </button>
        </div>
      </header>

      <div className="dashboard">
        {lesson && subject ? (
          <CurrentLessonCard lesson={lesson} subject={subject} />
        ) : (
          <section className="card tinted current">
            <h2>{data.lessons.length ? 'Tudo concluído' : 'Crie sua primeira trilha'}</h2>
            <p>
              {data.lessons.length
                ? 'Você terminou o essencial de todas as trilhas.'
                : 'Comece por um modelo pronto ou monte a sua.'}
            </p>
            <div className="row start">
              <Link className="button light" to="/trilhas">
                Ir para Trilhas
              </Link>
            </div>
          </section>
        )}
        <GoalCard
          week={lastWeeks(activity, today, 1)}
          goal={data.settings.weeklyGoalMinutes}
          today={today}
          onEdit={() => setDialog('goal')}
        />
        <div className="today">
          <ReviewCard today={today} />
          <UpNextCard lessons={upNext} />
          <ReadingCard />
          <ActivityCard
            activity={activity}
            today={today}
            onOpenHistory={() => setDialog('history')}
          />
        </div>
      </div>

      {dialog === 'account' && (
        <AccountDialog userName={userName} onSignOut={onSignOut} onClose={() => setDialog(null)} />
      )}
      {dialog === 'goal' && <GoalDialog onClose={() => setDialog(null)} />}
      {dialog === 'history' && <HistoryDialog onClose={() => setDialog(null)} />}
    </div>
  )
}
