import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { ProgressBar } from '../components/ProgressBar'
import { templates, type Template } from '../content/templates'
import { nextLesson, subjectProgress } from '../domain/progress'
import type { Subject } from '../domain/types'

interface Props {
  subjects: Subject[]
  onImport: (template: Template) => Promise<void>
}

export function SubjectsPage({ subjects, onImport }: Props) {
  const [importing, setImporting] = useState(false)
  const available = templates.filter((t) => !subjects.some((s) => s.title === t.title))

  async function start(template: Template) {
    setImporting(true)
    await onImport(template)
    setImporting(false)
  }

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
        {available.map((template) => (
          <section key={template.title} className="card template">
            <h2>{template.title}</h2>
            <p className="muted">
              {template.goal} {template.stages.length} etapas prontas.
            </p>
            <button className="primary" disabled={importing} onClick={() => void start(template)}>
              Começar esta trilha
            </button>
          </section>
        ))}
      </div>
    </>
  )
}
