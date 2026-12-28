import { useState } from 'react'
import { Link } from 'react-router'
import { themed } from '../../components/theme'
import { useStudy } from '../../data/StudyContext'
import { GoalDialog } from '../../dialogs/GoalDialog'
import { HistoryDialog } from '../../dialogs/HistoryDialog'
import { LessonDialog } from '../../dialogs/LessonDialog'
import { activityByDay, lastWeeks, totalMinutes } from '../../domain/activity'
import { formatMinutes, toDay } from '../../domain/dates'
import { greeting } from '../../domain/greeting'
import { lessonDetails } from '../../domain/labels'
import { currentStreak } from '../../domain/streak'
import {
  currentLesson,
  lessonsOfSubject,
  progressOf,
  queueOf,
  requiredLessons,
  subjectOfLesson,
} from '../../domain/trails'
import { ActivityCard } from './ActivityCard'
import { CurrentLessonCard } from './CurrentLessonCard'
import { ReadingCard } from './ReadingCard'
import { NotesCard } from './NotesCard'
import { ReviewCard } from './ReviewCard'
import { GoalCard } from './GoalCard'

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

interface Props {
  userName: string
  onSignOut: () => void
}

export function DashboardPage({ userName, onSignOut }: Props) {
  const { data } = useStudy()
  const [dialog, setDialog] = useState<'goal' | 'history' | null>(null)
  const [lessonId, setLessonId] = useState<string | null>(null)

  const now = new Date()
  const today = toDay(now)
  const activity = activityByDay(data)
  const twoWeeks = lastWeeks(activity, today, 2)
  const lastWeek = totalMinutes(twoWeeks.slice(0, 7))
  const week = twoWeeks.slice(7)
  const goal = data.settings.weeklyGoalMinutes

  const lesson = currentLesson(data)
  const subject = lesson && subjectOfLesson(data, lesson)
  const lessons = subject ? lessonsOfSubject(data, subject.id) : []
  const progress = progressOf(lessons)
  const remaining = requiredLessons(lessons)
    .filter(({ status }) => status !== 'done')
    .reduce((sum, { minutes }) => sum + minutes, 0)
  const upNext = subject
    ? queueOf(data, subject.id)
        .filter(({ id }) => id !== lesson.id)
        .slice(0, 4)
    : []

  const numbers = [
    [plural(currentStreak(activity.keys(), today), 'dia', 'dias'), 'em sequência'],
    [formatMinutes(lastWeek), 'na semana passada'],
    [`${progress.done} de ${progress.total}`, 'essenciais do tema'],
    [
      formatMinutes(remaining),
      remaining
        ? `de conteúdo restante, cerca de ${plural(Math.ceil(remaining / goal), 'semana', 'semanas')}`
        : 'de conteúdo restante',
    ],
  ]

  return (
    <div style={themed(subject?.color)}>
      <header className="page-header">
        <div>
          <h1>{greeting(userName, now.getHours())}</h1>
          <p className="muted">
            {now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
        </div>
        <button onClick={onSignOut}>Sair</button>
      </header>

      <div className="dashboard">
        {lesson && subject ? (
          <CurrentLessonCard
            lesson={lesson}
            subject={subject}
            onOpen={() => setLessonId(lesson.id)}
          />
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
        <dl className="numbers">
          {numbers.map(([value, label]) => (
            <div key={label} className="card">
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <ActivityCard
          activity={activity}
          today={today}
          onOpenHistory={() => setDialog('history')}
        />
        <section className="card panel">
          <h2>Depois dessa</h2>
          {!upNext.length && <p className="muted">Nada na fila.</p>}
          <ul className="list">
            {upNext.map((item) => (
              <li key={item.id}>
                <button className="list-button" onClick={() => setLessonId(item.id)}>
                  {item.title}
                  <small>{lessonDetails(item)}</small>
                </button>
              </li>
            ))}
          </ul>
        </section>
        <ReadingCard />
        <ReviewCard today={today} />
        <NotesCard subjectId={subject?.id} />
      </div>

      {dialog === 'goal' && <GoalDialog onClose={() => setDialog(null)} />}
      {dialog === 'history' && <HistoryDialog onClose={() => setDialog(null)} />}
      {lessonId && <LessonDialog lessonId={lessonId} onClose={() => setLessonId(null)} />}
    </div>
  )
}
