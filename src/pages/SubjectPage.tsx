import type { CSSProperties } from 'react'
import { Link, useParams } from 'react-router'
import { ProgressBar } from '../components/ProgressBar'
import { formatMinutes } from '../domain/dates'
import { nextLesson, stageProgress } from '../domain/progress'
import type { Lesson, LessonKind, LessonStatus, Subject } from '../domain/types'
import { EmptyPage } from './EmptyPage'

const KIND: Record<LessonKind, string> = {
  video: 'Vídeo',
  reading: 'Leitura',
  course: 'Curso',
  project: 'Projeto',
}

const STATUS: Record<LessonStatus, string> = {
  todo: 'A fazer',
  doing: 'Em andamento',
  done: 'Concluída',
}

type StatusChange = (lessonId: string, status: LessonStatus) => Promise<void>

function LessonRow({ lesson, onStatusChange }: { lesson: Lesson; onStatusChange: StatusChange }) {
  const details = [
    lesson.source,
    KIND[lesson.kind],
    lesson.minutes ? formatMinutes(lesson.minutes) : null,
    lesson.optional ? 'opcional' : null,
  ]
  return (
    <li className={lesson.status}>
      <div>
        {lesson.title}
        <small>{details.filter(Boolean).join(', ')}</small>
        {lesson.why && <small>{lesson.why}</small>}
      </div>
      <div className="lesson-actions">
        <select
          aria-label={`Situação de ${lesson.title}`}
          value={lesson.status}
          onChange={(event) => void onStatusChange(lesson.id, event.target.value as LessonStatus)}
        >
          {Object.entries(STATUS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        {lesson.url && (
          <a href={lesson.url} target="_blank" rel="noopener" aria-label={`Abrir ${lesson.title}`}>
            Abrir
          </a>
        )}
      </div>
    </li>
  )
}

export function SubjectPage({
  subjects,
  onStatusChange,
}: {
  subjects: Subject[]
  onStatusChange: StatusChange
}) {
  const { subjectId } = useParams()
  const subject = subjects.find(({ id }) => id === subjectId)
  if (!subject) return <EmptyPage title="Tema não encontrado" text="Volte para Trilhas." />

  const next = nextLesson(subject)
  const openStage = subject.stages.find((s) => s.lessons.some((l) => l === next))?.id

  return (
    <div style={{ '--subject': subject.color } as CSSProperties}>
      <Link to="/trilhas">Todos os temas</Link>
      <h1>{subject.title}</h1>
      <p className="muted">{subject.goal}</p>
      {subject.stages.map((stage, index) => {
        const progress = stageProgress(stage)
        return (
          <details key={stage.id} className="card stage" open={stage.id === openStage}>
            <summary>
              <h2>
                {index + 1}. {stage.title}
              </h2>
              <p className="muted">
                {stage.goal} {progress.done} de {progress.total}
              </p>
              <ProgressBar progress={progress} label={`Progresso em ${stage.title}`} />
            </summary>
            <ul>
              {stage.lessons.map((lesson) => (
                <LessonRow key={lesson.id} lesson={lesson} onStatusChange={onStatusChange} />
              ))}
            </ul>
          </details>
        )
      })}
    </div>
  )
}
