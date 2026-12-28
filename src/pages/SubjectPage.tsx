import type { CSSProperties } from 'react'
import { Link, useParams } from 'react-router'
import { ProgressBar } from '../components/ProgressBar'
import { formatMinutes } from '../domain/dates'
import { stageProgress } from '../domain/progress'
import type { Lesson, LessonKind, Subject } from '../domain/types'
import { EmptyPage } from './EmptyPage'

const KIND: Record<LessonKind, string> = {
  video: 'Vídeo',
  reading: 'Leitura',
  course: 'Curso',
  project: 'Projeto',
}

function LessonRow({ lesson }: { lesson: Lesson }) {
  const details = [
    lesson.source,
    KIND[lesson.kind],
    lesson.minutes ? formatMinutes(lesson.minutes) : null,
    lesson.optional ? 'opcional' : null,
  ]
  return (
    <li>
      <div>
        {lesson.title}
        <small>{details.filter(Boolean).join(', ')}</small>
        {lesson.why && <small>{lesson.why}</small>}
      </div>
      {lesson.url && (
        <a href={lesson.url} target="_blank" rel="noopener" aria-label={`Abrir ${lesson.title}`}>
          Abrir
        </a>
      )}
    </li>
  )
}

export function SubjectPage({ subjects }: { subjects: Subject[] }) {
  const { subjectId } = useParams()
  const subject = subjects.find(({ id }) => id === subjectId)
  if (!subject) return <EmptyPage title="Tema não encontrado" text="Volte para Trilhas." />

  return (
    <div style={{ '--subject': subject.color } as CSSProperties}>
      <Link to="/trilhas">Todos os temas</Link>
      <h1>{subject.title}</h1>
      <p className="muted">{subject.goal}</p>
      {subject.stages.map((stage, index) => {
        const progress = stageProgress(stage)
        return (
          <details key={stage.id} className="card stage" open={index === 0}>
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
                <LessonRow key={lesson.id} lesson={lesson} />
              ))}
            </ul>
          </details>
        )
      })}
    </div>
  )
}
