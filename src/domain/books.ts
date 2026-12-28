import type { Book } from './types'

export const bookPercent = ({ currentPage, totalPages }: Book) =>
  totalPages ? Math.min(100, Math.round((currentPage / totalPages) * 100)) : 0

export const pageLabel = ({ currentPage, totalPages }: Book) =>
  totalPages
    ? `Página ${Math.max(1, currentPage)} de ${totalPages}`
    : currentPage
      ? `Página ${currentPage}`
      : 'Não começado'

/** Abertos por último primeiro; depois os adicionados por último. */
export const sortedBooks = (books: Book[]) =>
  books.toSorted(
    (a, b) =>
      (b.lastOpenedAt ?? '').localeCompare(a.lastOpenedAt ?? '') ||
      b.createdAt.localeCompare(a.createdAt),
  )

/** O livro começado e ainda não terminado que foi aberto por último. */
export const currentBook = (books: Book[]) =>
  sortedBooks(books).find((book) => book.lastOpenedAt && bookPercent(book) < 100)

export const titleFromFile = (name: string) =>
  name
    .replace(/\.pdf$/i, '')
    .replace(/[_\s]+/g, ' ')
    .trim()
