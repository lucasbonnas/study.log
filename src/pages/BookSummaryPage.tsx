import { useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { BookCover } from '../components/BookCover'
import { ConfirmButton } from '../components/ConfirmButton'
import { EmptyState } from '../components/EmptyState'
import { Icon } from '../components/Icon'
import { Markdown } from '../components/Markdown'
import { themed } from '../components/theme'
import { usePageTitle } from '../components/usePageTitle'
import { useStudy } from '../data/StudyContext'
import { useNoteDraft } from '../data/useNoteDraft'
import { bookSummary, plainText } from '../domain/notes'
import { readingMinutes } from '../domain/text'
import type { Book, Note } from '../domain/types'
import { EmptyPage } from './EmptyPage'
import { SummaryOutline } from './SummaryOutline'

const MAX_FILE = 1024 * 1024

interface EditorProps {
  book: Book
  summary: Note | undefined
  onClose: () => void
}

function Editor({ book, summary, onClose }: EditorProps) {
  const { remove } = useStudy()
  const { draft, change, save, failed, dirty, isStored } = useNoteDraft(summary, {
    kind: 'summary',
    bookId: book.id,
    subjectId: book.subjectId,
  })
  const [problem, setProblem] = useState<string | null>(null)

  const write = (body: string) => change({ body, title: draft.title || `Resumo: ${book.title}` })

  async function importFile(file: File | undefined) {
    setProblem(null)
    if (!file) return
    if (file.size > MAX_FILE) return setProblem('O arquivo passa de 1 MB.')
    const text = (await file.text()).trim()
    if (!text) return setProblem('O arquivo está vazio.')
    write(text)
  }

  async function finish() {
    if (await save()) onClose()
  }

  async function deleteSummary() {
    await save()
    onClose()
    void remove('notes', draft.id)
  }

  return (
    <div className="form note-fields">
      {!draft.body && (
        <label className="file">
          <Icon name="upload" />
          Importe um arquivo Markdown
          <small>Escolha ou arraste um .md, ou escreva abaixo</small>
          <input
            type="file"
            accept=".md,.markdown,.txt,text/markdown,text/plain"
            onChange={(event) => void importFile(event.target.files?.[0])}
          />
        </label>
      )}
      {problem && <p role="alert">{problem}</p>}
      <textarea
        className="summary-text"
        aria-label="Resumo em Markdown"
        placeholder="# Ideia central&#10;&#10;Escreva ou cole aqui o resumo em Markdown."
        value={draft.body}
        onChange={(event) => write(event.target.value)}
      />
      <div className="row">
        {failed ? (
          <p role="alert">Não consegui salvar. Seu texto continua aqui.</p>
        ) : (
          <p className="muted" role="status">
            {dirty ? 'Salvando…' : isStored ? 'Salvo' : 'O resumo se salva sozinho.'}
          </p>
        )}
        <div className="row">
          {isStored && <ConfirmButton onConfirm={() => void deleteSummary()} />}
          <button className="primary" onClick={() => void finish()}>
            Pronto
          </button>
        </div>
      </div>
    </div>
  )
}

function Summary({ book }: { book: Book }) {
  const { data } = useStudy()
  const [editing, setEditing] = useState(false)
  const article = useRef<HTMLElement>(null)
  usePageTitle(`Resumo: ${book.title}`)

  const summary = bookSummary(data.notes, book.id)
  const subject = data.subjects.find(({ id }) => id === book.subjectId)
  const minutes = summary && readingMinutes(plainText(summary.body))

  return (
    <div className="book-summary" style={themed(subject?.color)}>
      <Link className="back" to="/biblioteca">
        <Icon name="back" />
        Biblioteca
      </Link>
      <header className="summary-header">
        <BookCover book={book} />
        <div>
          <h1>{book.title}</h1>
          <p className="muted">
            {[book.author, minutes && `resumo de ${minutes} min`].filter(Boolean).join(', ')}
          </p>
          {!editing && (
            <div className="row start">
              {book.fileId && (
                <Link className="button" to={`/biblioteca/${book.id}`}>
                  <Icon name="library" />
                  Abrir livro
                </Link>
              )}
              {summary && (
                <button className="quiet" onClick={() => setEditing(true)}>
                  Editar resumo
                </button>
              )}
            </div>
          )}
        </div>
      </header>

      {editing ? (
        <Editor book={book} summary={summary} onClose={() => setEditing(false)} />
      ) : summary ? (
        <div className="summary-body">
          <SummaryOutline text={summary.body} article={article} />
          <article className="summary-article" ref={article}>
            <Markdown
              text={summary.body}
              book={book.fileId ? `/biblioteca/${book.id}` : undefined}
            />
          </article>
        </div>
      ) : (
        <EmptyState icon="notes" title="Este livro ainda não tem resumo">
          Guarde aqui o essencial do livro, em Markdown, para reler em poucos minutos.
          <button className="primary" onClick={() => setEditing(true)}>
            <Icon name="plus" />
            Criar resumo
          </button>
        </EmptyState>
      )}
    </div>
  )
}

export function BookSummaryPage() {
  const { bookId } = useParams()
  const { data } = useStudy()
  const book = data.books.find(({ id }) => id === bookId)
  if (!book)
    return <EmptyPage title="Livro não encontrado" to="/biblioteca" section="a Biblioteca" />
  return <Summary key={book.id} book={book} />
}
