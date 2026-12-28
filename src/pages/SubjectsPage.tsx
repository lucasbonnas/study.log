import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { ProgressBar } from '../components/ProgressBar'
import { nextLesson, subjectProgress } from '../domain/progress'
import type { Subject } from '../domain/types'

export function SubjectsPage({ subjects }: { subjects: Subject[] }) {
  return (
    <>
      <h1>Trilhas</h1>
      <div className="subjects">
        {subjects.map((subject) => {
          const progress = subjectProgress(subject)
          return (
            <Link
              key={subject.id}
              to={subject.id}
              className="card subject"
              style={{ '--subject': subject.color } as CSSProperties}
            >
              <div className="subject-cover">
                <h2>{subject.title}</h2>
                <p>{subject.goal}</p>
                <strong>{progress.percent}%</strong>
              </div>
              <div className="subject-info">
                <ProgressBar progress={progress} label={`Progresso em ${subject.title}`} />
                <p className="muted">
                  {subject.stages.length} etapas, {progress.done} de {progress.total} essenciais
                </p>
                <p>A seguir: {nextLesson(subject)?.title ?? 'essencial concluído'}</p>
              </div>
            </Link>
          )
        })}
      </div>
    </>
  )
}
