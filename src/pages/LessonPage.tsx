import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Icon } from '../components/Icon'
import { StatusPicker } from '../components/StatusPicker'
import { BookCover } from '../components/BookCover'
import { themed } from '../components/theme'
import { usePageTitle } from '../components/usePageTitle'
import { useStudy } from '../data/StudyContext'
import { useTimer } from '../data/useTimer'
import { LessonFormDialog } from '../dialogs/LessonFormDialog'
import { bookOfLesson } from '../domain/books'
import { lessonDetails, openLabel } from '../domain/labels'
import { lessonsOfSubject, subjectOfLesson } from '../domain/trails'
import type { Lesson } from '../domain/types'
import { videoPlayer } from '../domain/video'
import { EmptyPage } from './EmptyPage'
import { LessonNotes } from './LessonNotes'

function Study({ lesson }: { lesson: Lesson }) {
  const { data } = useStudy()
  const timer = useTimer()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  usePageTitle(lesson.title)

  const subject = subjectOfLesson(data, lesson)
  const lessons = subject ? lessonsOfSubject(data, subject.id) : [lesson]
  const index = lessons.indexOf(lesson)
  const previous = lessons[index - 1]
  const next = lessons[index + 1]
  const video = videoPlayer(lesson.url)
  const book = bookOfLesson(data.books, lesson)
  const trail = { to: `/trilhas/${subject?.id}`, state: { open: [lesson.stageId] } }

  return (
    <div style={themed(subject?.color)}>
      <Link className="back" {...trail}>
        <Icon name="back" />
        {subject?.title}
      </Link>
      <header className="page-header">
        <div>
          <h1>{lesson.title}</h1>
          <p className="muted">{lessonDetails(lesson)}</p>
        </div>
        <button className="quiet" onClick={() => setEditing(true)}>
          Editar aula
        </button>
      </header>

      <div className="study">
        <div className="study-main">
          {video && (
            <iframe
              className="video"
              src={video}
              title={lesson.title}
              allow="accelerometer; encrypted-media; fullscreen; picture-in-picture"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          )}
          <div className={book && 'card lesson-book'}>
            {book && <BookCover book={book} />}
            <div className="about">
              {lesson.why && <p>{lesson.why}</p>}
              {lesson.topics && <p className="muted">Assuntos: {lesson.topics}</p>}
              <div className="row start">
                {book?.fileId && (
                  <Link className="button primary" to={`/biblioteca/${book.id}`}>
                    <Icon name="library" />
                    Abrir livro
                  </Link>
                )}
                {lesson.url && (
                  <a
                    className={video || book?.fileId ? 'button' : 'button primary'}
                    href={lesson.url}
                    target="_blank"
                    rel="noopener"
                  >
                    <Icon name="external" />
                    {video ? 'Abrir no YouTube' : book?.fileId ? 'Abrir link' : openLabel(lesson)}
                  </a>
                )}
                {lesson.slidesUrl && (
                  <a className="button" href={lesson.slidesUrl} target="_blank" rel="noopener">
                    Slides
                  </a>
                )}
                {!timer.startedAt && (
                  <button onClick={() => void timer.start({ lessonId: lesson.id })}>
                    <Icon name="timer" />
                    Cronometrar
                  </button>
                )}
              </div>
            </div>
          </div>
          <StatusPicker lesson={lesson} />
        </div>
        <LessonNotes lesson={lesson} subjectId={subject?.id} />
        <nav className="neighbors" aria-label="Outras aulas">
          {previous && (
            <Link className="button" to={`/trilhas/aula/${previous.id}`}>
              <span>
                <small>Anterior</small>
                {previous.title}
              </span>
            </Link>
          )}
          {next && (
            <Link
              className={`button next ${lesson.status === 'done' ? 'primary' : ''}`}
              to={`/trilhas/aula/${next.id}`}
            >
              <span>
                <small>Próxima</small>
                {next.title}
              </span>
            </Link>
          )}
        </nav>
      </div>

      {editing && (
        <LessonFormDialog
          lesson={lesson}
          stageId={lesson.stageId}
          onClose={() => setEditing(false)}
          onDeleted={() => void navigate(trail.to, { replace: true, state: trail.state })}
        />
      )}
    </div>
  )
}

export function LessonPage() {
  const { lessonId } = useParams()
  const { data } = useStudy()
  const lesson = data.lessons.find(({ id }) => id === lessonId)
  if (!lesson) return <EmptyPage title="Aula não encontrada" text="Volte para Trilhas." />
  return <Study key={lesson.id} lesson={lesson} />
}
