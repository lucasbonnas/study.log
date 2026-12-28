import type { Book, Lesson } from './types'

export const bookPercent = ({ currentPage, totalPages }: Book) =>
  totalPages ? Math.min(100, Math.round((currentPage / totalPages) * 100)) : 0

export const pageLabel = ({ currentPage, totalPages }: Book) =>
  !currentPage
    ? 'Não começado'
    : totalPages
      ? `Página ${currentPage} de ${totalPages}`
      : `Página ${currentPage}`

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

/** O livro da biblioteca que a aula manda ler: a fonte dela começa pelo título do livro. */
export const bookOfLesson = (books: Book[], { kind, source }: Lesson) =>
  kind === 'reading'
    ? books.find(({ title }) => source === title || source.startsWith(`${title},`))
    : undefined

export const titleFromFile = (name: string) =>
  name
    .replace(/\.pdf$/i, '')
    .replace(/[_\s]+/g, ' ')
    .trim()

/** Nome do PDF baixado, sem os sinais que os sistemas não aceitam em arquivos. */
export const fileNameOf = ({ title }: Pick<Book, 'title'>) =>
  `${
    title
      .replace(/[\\/:*?"<>|]/g, '')
      .replace(/\s+/g, ' ')
      .trim() || 'livro'
  }.pdf`
