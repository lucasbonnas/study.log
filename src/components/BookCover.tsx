import type { Book } from '../domain/types'

/** A capa do PDF. Sem ela, uma capa desenhada com o título, na cor do tema. */
export function BookCover({ book }: { book: Book }) {
  if (book.cover) return <img className="book-cover" src={book.cover} alt="" />
  return (
    <div className="book-cover" aria-hidden="true">
      <strong>{book.title}</strong>
      <span>{book.author}</span>
    </div>
  )
}
