import { Link } from 'react-router'
import { ProgressBar } from '../../components/ProgressBar'
import { useStudy } from '../../data/StudyContext'
import { bookPercent, currentBook, pageLabel } from '../../domain/books'

export function ReadingCard() {
  const { data } = useStudy()
  const book = currentBook(data.books)
  if (!book) return null

  return (
    <section className="card panel reading">
      <div>
        <h2>{book.title}</h2>
        <p className="muted">{pageLabel(book)}</p>
        <ProgressBar percent={bookPercent(book)} label={`Leitura de ${book.title}`} />
      </div>
      <Link className="button" to={book.fileId ? `/biblioteca/${book.id}` : '/biblioteca'}>
        Continuar lendo
      </Link>
    </section>
  )
}
