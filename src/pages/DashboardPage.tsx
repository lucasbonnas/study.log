import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { greeting } from '../domain/greeting'
import { nextLesson } from '../domain/progress'
import type { Subject } from '../domain/types'

interface Props {
  subjects: Subject[]
  userName: string
  onSignOut: () => void
}

export function DashboardPage({ subjects, userName, onSignOut }: Props) {
  const upNext = subjects.flatMap((subject) => {
    const lesson = nextLesson(subject)
    return lesson ? [{ subject, lesson }] : []
  })
  const now = new Date()

  return (
    <>
      <header className="page-header">
        <div>
          <h1>{greeting(userName, now.getHours())}</h1>
          <p className="muted">
            {now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
        </div>
        <button onClick={onSignOut}>Sair</button>
      </header>
      {!subjects.length && (
        <div className="card notice">
          <p>Você ainda não tem trilhas.</p>
          <Link to="/trilhas">Criar a primeira</Link>
        </div>
      )}
      {upNext.map(({ subject, lesson }) => (
        <section
          key={subject.id}
          className="card next"
          style={{ '--subject': subject.color } as CSSProperties}
        >
          <p>
            {subject.title}, {lesson.status === 'doing' ? 'em andamento' : 'a seguir'}
          </p>
          <h2>{lesson.title}</h2>
          {lesson.why && <p>{lesson.why}</p>}
          <div className="actions">
            {lesson.url && (
              <a className="button" href={lesson.url} target="_blank" rel="noopener">
                Abrir aula
              </a>
            )}
            <Link className="button ghost" to={`/trilhas/${subject.id}`}>
              Ver trilha
            </Link>
          </div>
        </section>
      ))}
    </>
  )
}
