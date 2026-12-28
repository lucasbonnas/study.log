import { useState } from 'react'
import { Dialog } from '../components/Dialog'
import { StatusPicker } from '../components/StatusPicker'
import { newestFirst } from '../domain/notes'
import { subjectOfLesson } from '../domain/trails'
import { useStudy } from '../data/StudyContext'
import { useTimer } from '../data/useTimer'
import { lessonDetails, openLabel } from '../domain/labels'
import { NoteList } from '../components/NoteList'
import type { Lesson } from '../domain/types'
import { LessonFormDialog } from './LessonFormDialog'
import { NoteDialog } from './NoteDialog'

function LessonNotes({ lesson }: { lesson: Lesson }) {
  const { data } = useStudy()
  const [writing, setWriting] = useState(false)
  return (
    <section>
      <header className="row">
        <h3>Notas da aula</h3>
        <button onClick={() => setWriting(true)}>Escrever nota</button>
      </header>
      <NoteList notes={newestFirst(data.notes.filter((note) => note.lessonId === lesson.id))} />
      {writing && (
        <NoteDialog
          start={{ lessonId: lesson.id, subjectId: subjectOfLesson(data, lesson)?.id }}
          onClose={() => setWriting(false)}
        />
      )}
    </section>
  )
}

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
      <LessonNotes lesson={lesson} />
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
