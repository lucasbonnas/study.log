import { Link } from 'react-router'
import { useStudy } from '../../data/StudyContext'
import { lessonDetails } from '../../domain/labels'
import {
  lessonsOf,
  openSubjects,
  progressOf,
  requiredLessons,
  stagesOf,
  studiedMinutes,
} from '../../domain/trails'
import type { Lesson, Subject } from '../../domain/types'

export function CurrentLessonCard({ lesson, subject }: { lesson: Lesson; subject: Subject }) {
  const { data, saveSettings } = useStudy()
  const trails = openSubjects(data)
  const stages = stagesOf(data, subject.id)
  const index = stages.findIndex(({ id }) => id === lesson.stageId)
  const lessons = lessonsOf(data, lesson.stageId)
  const progress = progressOf(lessons)

  return (
    <section className="card tinted current">
      <header className="row">
        {trails.length > 1 ? (
          <div className="trail-tabs" role="group" aria-label="Trilha em foco">
            {trails.map(({ id, title }) => (
              <button
                key={id}
                aria-pressed={id === subject.id}
                onClick={() => void saveSettings({ focusSubjectId: id })}
              >
                {title}
              </button>
            ))}
          </div>
        ) : (
          <p>{subject.title}</p>
        )}
        <p className="stage-count">
          Etapa {index + 1} de {stages.length}
        </p>
      </header>
      <h2>{lesson.title}</h2>
      <p className="why">{lesson.why}</p>
      <div className="row start">
        <Link className="button light" to={`/trilhas/aula/${lesson.id}`}>
          {lesson.status === 'doing' ? 'Continuar aula' : 'Começar aula'}
        </Link>
        <small>{lessonDetails(lesson, studiedMinutes(data, lesson.id))}</small>
      </div>
      <div className="dots" aria-hidden="true">
        {requiredLessons(lessons).map(({ id, status }) => (
          <i key={id} className={status} />
        ))}
      </div>
      <small>
        {stages[index]?.title}: {progress.done} de {progress.total}
      </small>
    </section>
  )
}
