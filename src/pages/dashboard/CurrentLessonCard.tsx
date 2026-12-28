import { useStudy } from '../../data/StudyContext'
import { useTimer } from '../../data/useTimer'
import { lessonDetails, openLabel } from '../../domain/labels'
import { lessonsOf, progressOf, requiredLessons, stagesOf } from '../../domain/trails'
import type { Lesson, Subject } from '../../domain/types'

interface Props {
  lesson: Lesson
  subject: Subject
  onOpen: () => void
}

export function CurrentLessonCard({ lesson, subject, onOpen }: Props) {
  const { data } = useStudy()
  const timer = useTimer()
  const stages = stagesOf(data, subject.id)
  const index = stages.findIndex(({ id }) => id === lesson.stageId)
  const lessons = lessonsOf(data, lesson.stageId)
  const progress = progressOf(lessons)

  return (
    <section className="card current">
      <p>{subject.title}</p>
      <h2>{lesson.title}</h2>
      <p>{lesson.why || lessonDetails(lesson)}</p>
      <div className="row start">
        {lesson.url && (
          <a className="button light" href={lesson.url} target="_blank" rel="noopener">
            {openLabel(lesson)}
          </a>
        )}
        {!timer.startedAt && (
          <button onClick={() => void timer.start({ lessonId: lesson.id })}>Cronometrar</button>
        )}
        <button onClick={onOpen}>Ver aula</button>
      </div>
      <div className="dots" aria-hidden="true">
        {requiredLessons(lessons).map(({ id, status }) => (
          <i key={id} className={status} />
        ))}
      </div>
      <small>
        Etapa {index + 1}, {stages[index]?.title}: {progress.done} de {progress.total}
      </small>
    </section>
  )
}
