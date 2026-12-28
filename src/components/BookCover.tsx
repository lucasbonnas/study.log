import type { Book } from '../domain/types'

/** Capa desenhada com o título, na cor do tema. */
export function BookCover({ book }: { book: Book }) {
  return (
    <div className="book-cover" aria-hidden="true">
      <strong>{book.title}</strong>
      <span>{book.author}</span>
    </div>
  )
}
