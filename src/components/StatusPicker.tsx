import { useStudy } from '../data/StudyContext'
import { toDay } from '../domain/dates'
import { STATUS_LABEL } from '../domain/labels'
import type { Lesson, LessonStatus } from '../domain/types'

export const statusChange = (status: LessonStatus) => ({
  status,
  completedOn: status === 'done' ? toDay(new Date()) : null,
})

export function StatusPicker({ lesson }: { lesson: Lesson }) {
  const { update } = useStudy()
  return (
    <div className="segments" role="group" aria-label="Situação">
      {(Object.keys(STATUS_LABEL) as LessonStatus[]).map((status) => (
        <button
          key={status}
          type="button"
          aria-pressed={lesson.status === status}
          onClick={() =>
            lesson.status !== status && void update('lessons', lesson.id, statusChange(status))
          }
        >
          {STATUS_LABEL[status]}
        </button>
      ))}
    </div>
  )
}
