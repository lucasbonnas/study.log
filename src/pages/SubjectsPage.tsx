import { useState } from 'react'
import { Link } from 'react-router'
import { Icon } from '../components/Icon'
import { themed } from '../components/theme'
import { templates, type Template } from '../content/templates'
import { usePageTitle } from '../components/usePageTitle'
import { useStudy } from '../data/StudyContext'
import { SubjectDialog } from '../dialogs/SubjectDialog'
import {
  lessonsOf,
  lessonsOfSubject,
  progressOf,
  queueOf,
  sortedSubjects,
  stagesOf,
} from '../domain/trails'
import type { Subject } from '../domain/types'

function SubjectCard({ subject }: { subject: Subject }) {
  const { data } = useStudy()
  const stages = stagesOf(data, subject.id)
  const progress = progressOf(lessonsOfSubject(data, subject.id))
  const next = queueOf(data, subject.id)[0]

  return (
    <Link to={subject.id} className="card subject" style={themed(subject.color)}>
      <div className="tinted subject-cover">
        <h2>{subject.title}</h2>
        <p>{subject.goal}</p>
        <strong>{progress.percent}%</strong>
      </div>
      <div className="subject-info">
        <div className="steps" aria-hidden="true">
          {stages.map((stage) => (
            <i key={stage.id}>
              <b style={{ width: `${progressOf(lessonsOf(data, stage.id)).percent}%` }} />
            </i>
          ))}
        </div>
        <p className="muted">
          {stages.length} {stages.length === 1 ? 'etapa' : 'etapas'}, {progress.done} de{' '}
          {progress.total} essenciais
        </p>
        <p className="subject-next">
          {next
            ? `A seguir: ${next.title}`
            : progress.total
              ? 'Essencial concluído'
              : 'Sem aulas ainda'}
        </p>
      </div>
    </Link>
  )
}

export function SubjectsPage() {
  usePageTitle('Trilhas')
  const { data, importSubject } = useStudy()
  const [creating, setCreating] = useState(false)
  const [importing, setImporting] = useState(false)
  const available = templates.filter((t) => !data.subjects.some((s) => s.title === t.title))

  async function start(template: Template) {
    setImporting(true)
    await importSubject(template)
    setImporting(false)
  }

  return (
    <>
      <header className="page-header">
        <h1>Trilhas</h1>
        <button className="primary" onClick={() => setCreating(true)}>
          <Icon name="plus" />
          Nova trilha
        </button>
      </header>
      <div className="subjects">
        {sortedSubjects(data).map((subject) => (
          <SubjectCard key={subject.id} subject={subject} />
        ))}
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
      {creating && <SubjectDialog onClose={() => setCreating(false)} />}
    </>
  )
}
