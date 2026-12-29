import { useEffect, useState } from 'react'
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
import { bookPercent, pageLabel, sortedBooks } from '../domain/books'
import type { Book } from '../domain/types'

function BookCard({ book, onEdit }: { book: Book; onEdit: () => void }) {
  const { data } = useStudy()
  const subject = data.subjects.find(({ id }) => id === book.subjectId)
  const notes = data.notes.filter((note) => note.bookId === book.id).length

  return (
    <article className="card book" style={themed(subject?.color)}>
      <BookCover book={book} />
      <div className="book-info">
        <header>
          <h2>{book.title}</h2>
          <button
            className="icon-button"
            aria-label={`Editar ${book.title}`}
            title="Editar"
            onClick={onEdit}
          >
            <Icon name="edit" />
          </button>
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
          {book.fileId ? (
            <Link className="button primary" to={book.id} aria-label={`Ler ${book.title}`}>
              Ler
            </Link>
          ) : (
            book.url && (
              <a className="button" href={book.url} target="_blank" rel="noopener">
                Abrir link
              </a>
            )
          )}
          <Link className="button" to={`${book.id}/resumo`} aria-label={`Resumo de ${book.title}`}>
            {bookSummary(data.notes, book.id) ? 'Resumo' : 'Escrever resumo'}
          </Link>
        </div>
      </div>
    </article>
  )
}

export function LibraryPage() {
  // Adianta o leitor, para o livro abrir sem esperar por ele. Se falhar, carrega ao abrir.
  useEffect(() => {
    import('../reader/ReaderPage').catch(() => {})
  }, [])

  usePageTitle('Biblioteca')
  const { data } = useStudy()
  const [dialog, setDialog] = useState<string | 'new' | null>(null)
  const editing = data.books.find(({ id }) => id === dialog)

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
      <div className="books">
        {sortedBooks(data.books).map((book) => (
          <BookCard key={book.id} book={book} onEdit={() => setDialog(book.id)} />
        ))}
      </div>
      {dialog === 'new' && <BookDialog onClose={() => setDialog(null)} />}
      {editing && <BookDialog book={editing} onClose={() => setDialog(null)} />}
    </>
  )
}
