import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Icon } from '../components/Icon'
import { StatusPicker } from '../components/StatusPicker'
import { ProgressBar } from '../components/ProgressBar'
import { BookCover } from '../components/BookCover'
import { themed } from '../components/theme'
import { usePageTitle } from '../components/usePageTitle'
import { useStudy } from '../data/StudyContext'
import { useTimer } from '../data/useTimer'
import { LessonFormDialog } from '../dialogs/LessonFormDialog'
import { bookLinkOf, bookOfLesson } from '../domain/books'
import { SessionDialog } from '../dialogs/SessionDialog'
import { lessonDetails, openLabel } from '../domain/labels'
import { lessonsOfSubject, studiedMinutes, subjectOfLesson } from '../domain/trails'
import type { Lesson } from '../domain/types'
import { videoPlayer } from '../domain/video'
import { EmptyPage } from './EmptyPage'
import { LessonNotes } from './LessonNotes'
import { useTheater } from './useTheater'

function Study({ lesson }: { lesson: Lesson }) {
  const { data } = useStudy()
  const timer = useTimer()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [logging, setLogging] = useState(false)
  usePageTitle(lesson.title)

  const subject = subjectOfLesson(data, lesson)
  const lessons = subject ? lessonsOfSubject(data, subject.id) : [lesson]
  const index = lessons.indexOf(lesson)
  const previous = lessons[index - 1]
  const next = lessons[index + 1]
  const video = videoPlayer(lesson.url)
  const { theater, toggle: toggleTheater } = useTheater(Boolean(video))
  const book = bookOfLesson(data.books, lesson)
  const bookLink = book?.fileId ? bookLinkOf(book, lesson) : null
  const studied = studiedMinutes(data, lesson.id)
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
          <p className="muted">{lessonDetails(lesson, studied)}</p>
          {studied > 0 && lesson.minutes > 0 && lesson.status !== 'done' && (
            <ProgressBar
              percent={Math.min(100, Math.round((studied / lesson.minutes) * 100))}
              label="Tempo estudado nesta aula"
            />
          )}
        </div>
        <div className="header-actions">
          {video && (
            <button
              className="quiet theater-button"
              title="Modo teatro (T)"
              aria-pressed={theater}
              onClick={toggleTheater}
            >
              <Icon name="theater" />
              {theater ? 'Sair do modo teatro' : 'Modo teatro'}
            </button>
          )}
          <button className="quiet edit" onClick={() => setEditing(true)}>
            <Icon name="edit" />
            <span>Editar aula</span>
          </button>
        </div>
      </header>

      <div className={theater ? 'study theater' : 'study'}>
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
            </div>
            <div className="row start">
              {bookLink && (
                <Link className="button primary" to={bookLink.to}>
                  <Icon name="library" />
                  Abrir livro
                </Link>
              )}
              {lesson.url && !bookLink?.own && (
                <a
                  className={video || bookLink ? 'button' : 'button primary'}
                  href={lesson.url}
                  target="_blank"
                  rel="noopener"
                >
                  <Icon name="external" />
                  {bookLink ? 'Abrir link' : openLabel(lesson)}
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
              <button className="quiet" onClick={() => setLogging(true)}>
                Registrar tempo
              </button>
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

      {logging && <SessionDialog lessonId={lesson.id} onClose={() => setLogging(false)} />}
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
  if (!lesson) return <EmptyPage title="Aula não encontrada" to="/trilhas" section="Trilhas" />
  return <Study key={lesson.id} lesson={lesson} />
}
