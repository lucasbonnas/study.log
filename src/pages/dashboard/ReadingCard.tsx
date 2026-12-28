import { Link } from 'react-router'
import { BookCover } from '../../components/BookCover'
import { ProgressBar } from '../../components/ProgressBar'
import { themed } from '../../components/theme'
import { useStudy } from '../../data/StudyContext'
import { bookPercent, currentBook, pageLabel } from '../../domain/books'

export function ReadingCard() {
  const { data } = useStudy()
  const book = currentBook(data.books)
  if (!book) return null

  const subject = data.subjects.find(({ id }) => id === book.subjectId)

  return (
    <section className="card panel reading" style={themed(subject?.color)}>
      <div className="reading-book">
        <BookCover book={book} />
        <div>
          <h2>{book.title}</h2>
          <p className="muted">{pageLabel(book)}</p>
          <ProgressBar percent={bookPercent(book)} label={`Leitura de ${book.title}`} />
        </div>
      </div>
      <Link className="button" to={book.fileId ? `/biblioteca/${book.id}` : '/biblioteca'}>
        <span>
          Continuar <span className="only-wide">lendo</span>
        </span>
      </Link>
    </section>
  )
}
