import { useState } from 'react'
import { Dialog } from '../components/Dialog'
import { StatusPicker } from '../components/StatusPicker'
import { useStudy } from '../data/StudyContext'
import { useTimer } from '../data/useTimer'
import { lessonDetails, openLabel } from '../domain/labels'
import { LessonFormDialog } from './LessonFormDialog'

export function LessonDialog({ lessonId, onClose }: { lessonId: string; onClose: () => void }) {
  const { data } = useStudy()
  const timer = useTimer()
  const [editing, setEditing] = useState(false)
  const lesson = data.lessons.find(({ id }) => id === lessonId)
  if (!lesson) return null

  return (
    <Dialog title={lesson.title} onClose={onClose}>
      <p className="muted">{lessonDetails(lesson)}</p>
      {lesson.why && <p>{lesson.why}</p>}
      {lesson.topics && <p className="muted">Assuntos: {lesson.topics}</p>}
      <div className="row start">
        {lesson.url && (
          <a className="button primary" href={lesson.url} target="_blank" rel="noopener">
            {openLabel(lesson)}
          </a>
        )}
        {lesson.slidesUrl && (
          <a className="button" href={lesson.slidesUrl} target="_blank" rel="noopener">
            Slides
          </a>
        )}
        {!timer.startedAt && (
          <button
            onClick={() => {
              void timer.start({ lessonId })
              onClose()
            }}
          >
            Cronometrar
          </button>
        )}
      </div>
      <StatusPicker lesson={lesson} />
      <div className="row start">
        <button className="quiet" onClick={() => setEditing(true)}>
          Editar aula
        </button>
      </div>
      {editing && (
        <LessonFormDialog
          lesson={lesson}
          stageId={lesson.stageId}
          onClose={() => setEditing(false)}
        />
      )}
    </Dialog>
  )
}
