import { useState, type KeyboardEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { Dialog } from '../components/Dialog'
import { themed } from '../components/theme'
import { useStudy } from '../data/StudyContext'
import { pageLabel } from '../domain/books'
import { lessonDetails } from '../domain/labels'
import { bookSummary, NOTE_LABEL, noteOrigin, noteTitle, subjectOfNote } from '../domain/notes'
import { excerpt, searchAll } from '../domain/search'
import { subjectOfLesson } from '../domain/trails'
import type { Note } from '../domain/types'

interface Result {
  id: string
  title: string
  detail: ReactNode
  color: string | undefined
  open: () => void
}

interface Props {
  onOpenNote: (note: Note) => void
  onClose: () => void
}

/** As setas andam pelos resultados e Enter, no campo, abre o primeiro. */
function moveFocus(event: KeyboardEvent<HTMLElement>) {
  const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
  if (!step) return
  event.preventDefault()
  const stops = [
    ...event.currentTarget.querySelectorAll<HTMLElement>('[type="search"], .list-button'),
  ]
  const current = stops.indexOf(document.activeElement as HTMLElement)
  stops[Math.min(stops.length - 1, Math.max(0, current + step))]?.focus()
}

/** Procura em trilhas, aulas, livros e notas de uma vez. */
export function SearchDialog({ onOpenNote, onClose }: Props) {
  const { data } = useStudy()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const found = searchAll(data, search)

  const visit = (to: string) => () => {
    onClose()
    void navigate(to)
  }
  /** O resumo de um livro é longo demais para uma janela, então abre na página dele. */
  const openNote = (note: Note) =>
    note.bookId && bookSummary(data.notes, note.bookId)?.id === note.id
      ? visit(`/biblioteca/${note.bookId}/resumo`)
      : () => onOpenNote(note)
  const colorOf = (subjectId: string | null) =>
    data.subjects.find(({ id }) => id === subjectId)?.color

  const groups: [string, Result[]][] = found
    ? [
        [
          'Trilhas',
          found.subjects.map(({ id, title, goal, color }) => ({
            id,
            title,
            detail: goal,
            color,
            open: visit(`/trilhas/${id}`),
          })),
        ],
        [
          'Aulas',
          found.lessons.map((lesson) => ({
            id: lesson.id,
            title: lesson.title,
            detail: lessonDetails(lesson),
            color: subjectOfLesson(data, lesson)?.color,
            open: visit(`/trilhas/aula/${lesson.id}`),
          })),
        ],
        [
          'Livros',
          found.books.map((book) => ({
            id: book.id,
            title: book.title,
            detail: [book.author, pageLabel(book)].filter(Boolean).join(', '),
            color: colorOf(book.subjectId),
            open: visit(book.fileId ? `/biblioteca/${book.id}` : '/biblioteca'),
          })),
        ],
        [
          'Notas',
          found.notes.map((note) => ({
            id: note.id,
            title: noteTitle(note),
            detail: (
              <>
                {NOTE_LABEL[note.kind]}, {noteOrigin(data, note)}
                <span className="excerpt">{excerpt(note, search)}</span>
              </>
            ),
            color: subjectOfNote(data, note)?.color,
            open: openNote(note),
          })),
        ],
      ]
    : []
  const filled = groups.filter(([, results]) => results.length)

  return (
    <Dialog title="Buscar" onClose={onClose}>
      <form
        className="search-all"
        onKeyDown={moveFocus}
        onSubmit={(event) => {
          event.preventDefault()
          filled[0]?.[1][0]?.open()
        }}
      >
        <input
          type="search"
          autoFocus
          aria-label="Buscar em tudo"
          placeholder="Aulas, livros e notas"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        {found && !filled.length && (
          <p className="muted" role="status">
            Nada encontrado. Tente outra palavra.
          </p>
        )}
        {filled.map(([label, results]) => (
          <section key={label} aria-label={label}>
            <h3>{label}</h3>
            <ul className="list">
              {results.map(({ id, title, detail, color, open }) => (
                <li key={id} style={themed(color)}>
                  <button type="button" className="list-button" onClick={open}>
                    {title}
                    <small>{detail}</small>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </form>
    </Dialog>
  )
}
