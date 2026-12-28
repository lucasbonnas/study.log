import { useCallback, useEffect, useRef, useState, type UIEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { Icon } from '../components/Icon'
import { usePageTitle } from '../components/usePageTitle'
import { useStudy } from '../data/StudyContext'
import { useTimer } from '../data/useTimer'
import { NoteDialog } from '../dialogs/NoteDialog'
import type { Book, Note } from '../domain/types'
import { EmptyPage } from '../pages/EmptyPage'
import { clampPage } from './layout'
import { NotesPanel } from './NotesPanel'
import { OutlinePanel } from './OutlinePanel'
import { PageScroller } from './PageScroller'
import { SearchPanel } from './SearchPanel'
import { readSelection, type SelectedText } from './selection'
import { renderCover } from './cover'
import { usePdf } from './usePdf'
import { useReadingProgress } from './useReadingProgress'
import './reader.css'

type Panel = 'outline' | 'search' | 'notes'

const PANELS: Record<Panel, string> = { outline: 'Sumário', search: 'Buscar', notes: 'Notas' }
const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3]
const isNarrow = () => window.matchMedia('(max-width: 899px)').matches

/** Espera um pouco antes de sumir, para dar tempo de tocar no botão. */
function useSelectedText() {
  const [selected, setSelected] = useState<SelectedText | null>(null)
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>
    const read = () => {
      clearTimeout(timeout)
      timeout = setTimeout(() => setSelected(readSelection()), 250)
    }
    document.addEventListener('selectionchange', read)
    return () => {
      clearTimeout(timeout)
      document.removeEventListener('selectionchange', read)
    }
  }, [])
  const clear = () => {
    document.getSelection()?.removeAllRanges()
    setSelected(null)
  }
  return { selected, clear }
}

/** No celular, os botões somem ao descer a página e voltam ao subir. */
function useImmersion() {
  const [immersed, setImmersed] = useState(false)
  const lastTop = useRef(0)
  function onScroll({ target }: UIEvent) {
    if (!(target instanceof Element) || !target.matches('.scroller')) return
    const distance = target.scrollTop - lastTop.current
    lastTop.current = target.scrollTop
    // Um salto grande é uma troca de página pelo sumário, pela busca ou pelo número.
    if (Math.abs(distance) > target.clientHeight / 2) setImmersed(false)
    else if (Math.abs(distance) > 4) setImmersed(distance > 0)
  }
  return { immersed, onScroll }
}

function PageInput({ page, onGo }: { page: number; onGo: (page: number) => void }) {
  const [typed, setTyped] = useState<string | null>(null)
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        if (typed) onGo(Number(typed))
        setTyped(null)
      }}
    >
      <input
        inputMode="numeric"
        aria-label="Página"
        value={typed ?? page}
        onFocus={(event) => event.target.select()}
        onChange={(event) => setTyped(event.target.value)}
        onBlur={() => setTyped(null)}
      />
    </form>
  )
}

function Reader({ book, fileId, startPage }: { book: Book; fileId: string; startPage: number }) {
  const { data, insert, update } = useStudy()
  const timer = useTimer()
  usePageTitle(book.title)
  // A página salva muda durante a leitura; a de abertura, não.
  const [firstPage] = useState(startPage)
  const { opened, error } = usePdf(fileId, firstPage)
  const [page, setPage] = useState(firstPage)
  const [target, setTarget] = useState<{ page: number } | null>(null)
  const [zoom, setZoom] = useState(1)
  const [panel, setPanel] = useState<Panel | null>(null)
  const [query, setQuery] = useState('')
  const [openedNoteId, setOpenedNoteId] = useState<string | null>(null)
  const [writing, setWriting] = useState(false)
  const { selected, clear } = useSelectedText()
  const { immersed, onScroll } = useImmersion()

  const total = opened?.document.numPages
  useReadingProgress(book, page, total)

  const missingCover = !book.cover
  useEffect(() => {
    if (!opened || !missingCover) return
    // Sem a capa, a leitura segue igual; ela é criada na próxima abertura.
    renderCover(opened.document)
      .then((cover) => update('books', book.id, { cover }))
      .catch(() => {})
  }, [opened, missingCover, book.id, update])

  const notes = data.notes.filter((note) => note.bookId === book.id)
  const openedNote = notes.find(({ id }) => id === openedNoteId)
  const openNote = useCallback((note: Note) => setOpenedNoteId(note.id), [])

  function go(wanted: number) {
    if (!total) return
    setTarget({ page: clampPage(wanted, total) })
    if (isNarrow()) setPanel(null)
  }

  const step = (offset: -1 | 1) => setZoom(ZOOMS[ZOOMS.indexOf(zoom) + offset] ?? zoom)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'f') {
        event.preventDefault()
        setPanel('search')
        return
      }
      const busy =
        event.target instanceof Element && event.target.closest('input, textarea, dialog')
      if (busy || !total) return
      const offset = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
      if (offset) setTarget({ page: clampPage(page + offset, total) })
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [page, total])

  function highlight({ openAfter }: { openAfter: boolean }) {
    if (!selected) return
    const id = crypto.randomUUID()
    const now = new Date().toISOString()
    void insert('notes', {
      id,
      subjectId: book.subjectId,
      lessonId: null,
      bookId: book.id,
      kind: 'highlight',
      title: '',
      body: '',
      quote: selected.quote,
      page: selected.page,
      highlightRects: selected.rects,
      pinned: false,
      resolved: false,
      reviewStep: null,
      reviewDue: null,
      createdAt: now,
      updatedAt: now,
    })
    if (openAfter) setOpenedNoteId(id)
    clear()
  }

  return (
    <div className={immersed && !panel ? 'reader immersed' : 'reader'}>
      <header className="reader-bar">
        <Link className="icon-button" to="/biblioteca" aria-label="Voltar para a Biblioteca">
          <Icon name="back" />
        </Link>
        <h1>{book.title}</h1>
        {!timer.startedAt && (
          <button
            aria-label="Cronometrar"
            title="Cronometrar"
            onClick={() => void timer.start({ bookId: book.id })}
          >
            <Icon name="timer" />
            <span className="only-wide">Cronometrar</span>
          </button>
        )}
        <div className="reader-tools">
          <PageInput page={page} onGo={go} />
          <span className="muted">de {total ?? '…'}</span>
          <button
            aria-label="Diminuir"
            title="Diminuir"
            disabled={zoom === ZOOMS[0]}
            onClick={() => step(-1)}
          >
            <Icon name="minus" />
          </button>
          <button
            aria-label="Aumentar"
            title="Aumentar"
            disabled={zoom === ZOOMS.at(-1)}
            onClick={() => step(1)}
          >
            <Icon name="plus" />
          </button>
          {(Object.keys(PANELS) as Panel[]).map((name) => (
            <button
              key={name}
              aria-label={PANELS[name]}
              title={PANELS[name]}
              aria-pressed={panel === name}
              onClick={() => setPanel(panel === name ? null : name)}
            >
              <Icon name={name} />
            </button>
          ))}
        </div>
      </header>

      <div className="reader-body" onScrollCapture={onScroll}>
        {opened ? (
          <PageScroller
            opened={opened}
            zoom={zoom}
            initialPage={clampPage(firstPage, opened.document.numPages)}
            target={target}
            highlights={notes}
            query={panel === 'search' ? query : ''}
            onPageChange={setPage}
            onOpenHighlight={openNote}
          />
        ) : (
          <p className="reader-message" role={error ? 'alert' : 'status'}>
            {error ?? 'Abrindo o PDF…'}
          </p>
        )}
        {panel && opened && (
          <aside className="reader-panel" aria-label={PANELS[panel]}>
            <header className="row">
              <h2>{PANELS[panel]}</h2>
              <button
                className="icon-button"
                aria-label="Fechar"
                title="Fechar"
                onClick={() => setPanel(null)}
              >
                <Icon name="close" />
              </button>
            </header>
            {panel === 'outline' && (
              <OutlinePanel document={opened.document} page={page} onGo={go} />
            )}
            {panel === 'search' && (
              <SearchPanel document={opened.document} query={query} onQuery={setQuery} onGo={go} />
            )}
            {panel === 'notes' && (
              <NotesPanel
                notes={notes}
                page={page}
                onWrite={() => setWriting(true)}
                onOpen={openNote}
                onGo={go}
              />
            )}
          </aside>
        )}
        {selected && (
          // Não deixa o toque nos botões desfazer a seleção.
          <div className="selection-bar" onPointerDown={(event) => event.preventDefault()}>
            <button className="primary" onClick={() => highlight({ openAfter: false })}>
              Destacar
            </button>
            <button onClick={() => highlight({ openAfter: true })}>Destacar e anotar</button>
          </div>
        )}
      </div>

      {openedNote && (
        <NoteDialog key={openedNote.id} note={openedNote} onClose={() => setOpenedNoteId(null)} />
      )}
      {writing && (
        <NoteDialog
          start={{ bookId: book.id, subjectId: book.subjectId, page }}
          onClose={() => setWriting(false)}
        />
      )}
    </div>
  )
}

export default function ReaderPage() {
  const { bookId } = useParams()
  const [params] = useSearchParams()
  const { data } = useStudy()
  const book = data.books.find(({ id }) => id === bookId)
  if (!book?.fileId)
    return <EmptyPage title="PDF não encontrado" to="/biblioteca" section="a Biblioteca" />
  return (
    <Reader
      key={`${book.id}-${params}`}
      book={book}
      fileId={book.fileId}
      startPage={Number(params.get('p')) || Math.max(1, book.currentPage)}
    />
  )
}
