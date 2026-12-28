import { Link } from 'react-router'
import { lessonDetails } from '../../domain/labels'
import type { Lesson } from '../../domain/types'

export function UpNextCard({ lessons }: { lessons: Lesson[] }) {
  return (
    <section className="card panel up-next">
      <h2>Depois dessa</h2>
      {!lessons.length && <p className="muted">Nada na fila.</p>}
      <ul className="list">
        {lessons.map((lesson) => (
          <li key={lesson.id}>
            <Link className="list-button" to={`/trilhas/aula/${lesson.id}`}>
              {lesson.title}
              <small>{lessonDetails(lesson)}</small>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
