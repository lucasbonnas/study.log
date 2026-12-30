import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { BookCover } from '../components/BookCover'
import { EmptyState } from '../components/EmptyState'
import { Icon } from '../components/Icon'
import { ProgressBar } from '../components/ProgressBar'
import { themed } from '../components/theme'
import { usePageTitle } from '../components/usePageTitle'
import { useStudy } from '../data/StudyContext'
import { BookDialog } from '../dialogs/BookDialog'
import { bookSummary } from '../domain/notes'
import { bookPercent, currentBook, pageLabel, sortedBooks } from '../domain/books'
import { sortedSubjects } from '../domain/trails'
import type { Book, StudyData } from '../domain/types'

interface BookProps {
  book: Book
  onEdit: () => void
}

function useBookDetails(book: Book) {
  const { data } = useStudy()
  return {
    subject: data.subjects.find(({ id }) => id === book.subjectId),
    notes: data.notes.filter((note) => note.bookId === book.id).length,
    hasSummary: Boolean(bookSummary(data.notes, book.id)),
  }
}

function EditButton({ book, onEdit }: BookProps) {
  return (
    <button
      className="icon-button"
      aria-label={`Editar ${book.title}`}
      title="Editar"
      onClick={onEdit}
    >
      <Icon name="edit" />
    </button>
  )
}

/** Leva ao PDF ou, sem ele, ao link do livro. Um livro de papel não tem o que abrir. */
function OpenBook({ book, children }: { book: Book; children: ReactNode }) {
  if (book.fileId)
    return (
      <Link className="open-book" to={book.id} aria-label={`Ler ${book.title}`}>
        {children}
      </Link>
    )
  if (book.url)
    return (
      <a
        className="open-book"
        href={book.url}
        target="_blank"
        rel="noopener"
        aria-label={`Abrir link de ${book.title}`}
      >
        {children}
      </a>
    )
  return children
}

/** O livro em andamento, em destaque. */
function CurrentBook({ book, onEdit }: BookProps) {
  const { subject, notes, hasSummary } = useBookDetails(book)

  return (
    <section className="card book" aria-label="Lendo agora" style={themed(subject?.color)}>
      <OpenBook book={book}>
        <BookCover book={book} />
      </OpenBook>
      <div className="book-info">
        <header>
          <div>
            <p className="muted">Lendo agora</p>
            <h2>{book.title}</h2>
          </div>
          <EditButton book={book} onEdit={onEdit} />
        </header>
        <p className="muted">
          {[book.author, subject?.title].filter(Boolean).join(', ') || 'Sem trilha'}
        </p>
        <ProgressBar percent={bookPercent(book)} label={`Leitura de ${book.title}`} />
        <p className="muted">
          {pageLabel(book)}
          {notes > 0 && `, ${notes} ${notes === 1 ? 'nota' : 'notas'}`}
        </p>
        <div className="row start">
          {book.fileId && (
            <Link className="button primary" to={book.id} aria-label={`Continuar ${book.title}`}>
              Continuar
            </Link>
          )}
          <Link className="button" to={`${book.id}/resumo`} aria-label={`Resumo de ${book.title}`}>
            {hasSummary ? 'Resumo' : 'Escrever resumo'}
          </Link>
        </div>
      </div>
    </section>
  )
}

function ShelfBook({ book, onEdit }: BookProps) {
  const { subject, hasSummary } = useBookDetails(book)
  const percent = bookPercent(book)

  return (
    <article className="shelf-book" style={themed(subject?.color)}>
      <OpenBook book={book}>
        <BookCover book={book} />
      </OpenBook>
      <h2>{book.title}</h2>
      <p className="muted">{book.author || 'Sem autor'}</p>
      {percent > 0 && <ProgressBar percent={percent} label={`Leitura de ${book.title}`} />}
      <footer>
        <Link to={`${book.id}/resumo`} aria-label={`Resumo de ${book.title}`}>
          {hasSummary ? 'Resumo' : 'Escrever resumo'}
        </Link>
        <EditButton book={book} onEdit={onEdit} />
      </footer>
    </article>
  )
}

const NO_TRAIL = 'sem-trilha'

/** As trilhas que têm livros, para filtrar. Com uma só, não há o que filtrar. */
function trailsOf(data: StudyData) {
  const { books } = data
  const trails = sortedSubjects(data)
    .filter(({ id }) => books.some((book) => book.subjectId === id))
    .map(({ id, title }) => ({ id, title }))
  if (books.some((book) => !book.subjectId)) trails.push({ id: NO_TRAIL, title: 'Sem trilha' })
  return trails.length > 1 ? trails : []
}

export function LibraryPage() {
  // Adianta o leitor, para o livro abrir sem esperar por ele. Se falhar, carrega ao abrir.
  useEffect(() => {
    import('../reader/ReaderPage').catch(() => {})
  }, [])

  usePageTitle('Biblioteca')
  const { data } = useStudy()
  const [dialog, setDialog] = useState<string | 'new' | null>(null)
  const [chosenTrail, setChosenTrail] = useState('')
  const editing = data.books.find(({ id }) => id === dialog)

  const trails = trailsOf(data)
  const trail = trails.some(({ id }) => id === chosenTrail) ? chosenTrail : ''
  const reading = trail ? undefined : currentBook(data.books)
  const shelf = sortedBooks(data.books).filter(
    (book) => book !== reading && (!trail || (book.subjectId ?? NO_TRAIL) === trail),
  )

  return (
    <>
      <header className="page-header">
        <h1>Biblioteca</h1>
        <button className="primary" onClick={() => setDialog('new')}>
          <Icon name="plus" />
          Adicionar
        </button>
      </header>
      {!data.books.length && (
        <EmptyState icon="library" title="Sua estante está vazia">
          Adicione um PDF para ler, destacar e anotar aqui. Livros de papel e links também cabem.
        </EmptyState>
      )}
      <div className="library">
        {trails.length > 0 && (
          <div className="chips" role="group" aria-label="Trilha dos livros">
            {[{ id: '', title: 'Todos' }, ...trails].map(({ id, title }) => (
              <button key={id} aria-pressed={trail === id} onClick={() => setChosenTrail(id)}>
                {title}
              </button>
            ))}
          </div>
        )}
        {reading && <CurrentBook book={reading} onEdit={() => setDialog(reading.id)} />}
        {shelf.length > 0 && (
          <div className="shelf">
            {shelf.map((book) => (
              <ShelfBook key={book.id} book={book} onEdit={() => setDialog(book.id)} />
            ))}
          </div>
        )}
      </div>
      {dialog === 'new' && <BookDialog onClose={() => setDialog(null)} />}
      {editing && <BookDialog book={editing} onClose={() => setDialog(null)} />}
    </>
  )
}
