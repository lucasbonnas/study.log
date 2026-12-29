import { useCallback, useEffect, useRef, useState, type UIEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { Icon } from '../components/Icon'
import { usePageTitle } from '../components/usePageTitle'
import { useStudy } from '../data/StudyContext'
import { useTimer } from '../data/useTimer'
import { NoteDialog } from '../dialogs/NoteDialog'
import { chapterInProgress } from '../domain/books'
import { COLOR_LABEL, plural } from '../domain/labels'
import { HIGHLIGHT_COLORS, type Book, type HighlightColor, type Note } from '../domain/types'
import { EmptyPage } from '../pages/EmptyPage'
import { clampPage } from './layout'
import { chapterAt } from './outline'
import { NotesPanel } from './NotesPanel'
import { OutlinePanel } from './OutlinePanel'
import { readOutline, type OutlineItem } from './pdf'
import { PageScroller } from './PageScroller'
import { SearchPanel } from './SearchPanel'
import { readSelection, type SelectedText } from './selection'
import { renderCover } from './cover'
import { usePdf } from './usePdf'
import { useReaderPrefs } from './useReaderPrefs'
import { useReadingProgress } from './useReadingProgress'
import { nextScale, parseZoom, SCALES, ZOOM_LABEL } from './zoom'
import './reader.css'

type Panel = 'outline' | 'search' | 'notes'

const PANELS: Record<Panel, string> = { outline: 'Sumário', search: 'Buscar', notes: 'Notas' }
/** Tempo em que o botão de voltar ao ponto anterior fica na tela, depois de um salto. */
const RETURN_FOR = 20_000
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
  const lesson = chapterInProgress(data.books, data.lessons, book.id)
  usePageTitle(book.title)
  // A página salva muda durante a leitura; a de abertura, não.
  const [firstPage] = useState(startPage)
  const { opened, error } = usePdf(fileId, firstPage)
  const [page, setPage] = useState(firstPage)
  const [target, setTarget] = useState<{ page: number } | null>(null)
  const [returnTo, setReturnTo] = useState<number | null>(null)
  const { zoom, dark, color, change } = useReaderPrefs()
  const [scale, setScale] = useState(1)
  const [outline, setOutline] = useState<OutlineItem[] | null>(null)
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

  useEffect(() => {
    if (!opened) return
    let closed = false
    readOutline(opened.document)
      .catch(() => [])
      .then((items) => {
        if (!closed) setOutline(items)
      })
    return () => {
      closed = true
    }
  }, [opened])

  useEffect(() => {
    if (returnTo === null) return
    const timeout = setTimeout(() => setReturnTo(null), RETURN_FOR)
    return () => clearTimeout(timeout)
  }, [returnTo])

  const chapter = outline && total ? chapterAt(outline, page, total) : null
  const notes = data.notes.filter((note) => note.bookId === book.id)
  const openedNote = notes.find(({ id }) => id === openedNoteId)
  const openNote = useCallback((note: Note) => setOpenedNoteId(note.id), [])

  const latestPage = useRef(page)
  useEffect(() => {
    latestPage.current = page
  }, [page])

  const go = useCallback(
    (wanted: number) => {
      if (!total) return
      const next = clampPage(wanted, total)
      if (Math.abs(next - latestPage.current) > 1) setReturnTo(latestPage.current)
      setTarget({ page: next })
      if (isNarrow()) setPanel(null)
    },
    [total],
  )

  const turn = (offset: 1 | -1) => total && setTarget({ page: clampPage(page + offset, total) })
  const step = (direction: 1 | -1) => change({ zoom: nextScale(scale, direction) })

  function handleKey(event: KeyboardEvent) {
    const command = event.ctrlKey || event.metaKey
    const within = (selector: string) =>
      event.target instanceof Element && event.target.closest(selector)
    if (within('dialog') || document.querySelector('dialog[open]')) return
    if (command && event.key === 'f') {
      event.preventDefault()
      setPanel('search')
      return
    }
    if (event.key === 'Escape') setPanel(null)
    if (event.altKey || within('input, select, textarea')) return
    const zoomKeys: Record<string, () => void> = {
      '+': () => step(1),
      '=': () => step(1),
      '-': () => step(-1),
      '0': () => change({ zoom: 'auto' }),
    }
    const pageKeys: Record<string, () => void> = {
      ArrowRight: () => turn(1),
      ArrowLeft: () => turn(-1),
    }
    const act = zoomKeys[event.key] ?? (command ? undefined : pageKeys[event.key])
    if (!act) return
    event.preventDefault()
    act()
  }
  const latestHandleKey = useRef(handleKey)
  useEffect(() => {
    latestHandleKey.current = handleKey
  })
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => latestHandleKey.current(event)
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  function highlight(chosen: HighlightColor, { openAfter }: { openAfter: boolean }) {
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
      highlightColor: chosen,
      pinned: false,
      resolved: false,
      reviewStep: null,
      reviewDue: null,
      createdAt: now,
      updatedAt: now,
    })
    if (chosen !== color) change({ color: chosen })
    if (openAfter) setOpenedNoteId(id)
    clear()
  }

  return (
    <div
      className={['reader', immersed && !panel && 'immersed', dark && 'dark-pages']
        .filter(Boolean)
        .join(' ')}
    >
      <header className="reader-bar">
        <Link className="icon-button" to="/biblioteca" aria-label="Voltar para a Biblioteca">
          <Icon name="back" />
        </Link>
        <div className="reader-title">
          <h1>{book.title}</h1>
          {chapter && (
            <small>
              {chapter.title}
              {chapter.left > 0 && `, ${plural(chapter.left, 'página', 'páginas')} até o fim`}
            </small>
          )}
        </div>
        <button
          className="icon-button"
          aria-label="Páginas escuras"
          title="Páginas escuras"
          aria-pressed={dark}
          onClick={() => change({ dark: !dark })}
        >
          <Icon name="moon" />
        </button>
        {!timer.startedAt && (
          <button
            className="start-timer"
            aria-label="Cronometrar"
            title="Cronometrar"
            onClick={() => void timer.start(lesson ? { lessonId: lesson.id } : { bookId: book.id })}
          >
            <Icon name="timer" />
            <span className="only-wide">Cronometrar</span>
          </button>
        )}
        <div className="reader-tools">
          <div className="tool-group">
            <button
              className="only-wide"
              aria-label="Página anterior"
              title="Página anterior (←)"
              disabled={page <= 1}
              onClick={() => turn(-1)}
            >
              <Icon name="back" />
            </button>
            <PageInput page={page} onGo={go} />
            <span className="muted">de {total ?? '…'}</span>
            <button
              className="only-wide"
              aria-label="Próxima página"
              title="Próxima página (→)"
              disabled={!total || page >= total}
              onClick={() => turn(1)}
            >
              <Icon name="next" />
            </button>
          </div>
          <div className="tool-group">
            <button
              aria-label="Diminuir"
              title="Diminuir (−)"
              disabled={scale <= SCALES[0]!}
              onClick={() => step(-1)}
            >
              <Icon name="minus" />
            </button>
            <select
              className="only-wide"
              aria-label="Zoom"
              value={typeof zoom === 'number' ? 'exact' : zoom}
              onChange={(event) => change({ zoom: parseZoom(event.target.value) })}
            >
              {/* A escala em uso aparece fechada; aberta, a lista mostra as opções. */}
              {typeof zoom === 'number' && <option value="exact">{Math.round(zoom * 100)}%</option>}
              {Object.entries(ZOOM_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
              {SCALES.map((value) => (
                <option key={value} value={value}>
                  {value * 100}%
                </option>
              ))}
            </select>
            <button
              aria-label="Aumentar"
              title="Aumentar (+)"
              disabled={scale >= SCALES.at(-1)!}
              onClick={() => step(1)}
            >
              <Icon name="plus" />
            </button>
          </div>
          <div className="tool-group">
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
        </div>
        {total && (
          <div
            className="progress"
            role="progressbar"
            aria-label="Progresso da leitura"
            aria-valuenow={Math.round((page / total) * 100)}
          >
            <span style={{ width: `${(page / total) * 100}%` }} />
          </div>
        )}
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
            onGo={go}
            onZoom={(wanted) => change({ zoom: wanted })}
            onScale={setScale}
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
            {panel === 'outline' && <OutlinePanel items={outline} page={page} onGo={go} />}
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
        {returnTo !== null && !selected && !(panel && isNarrow()) && (
          <button
            className="return-button"
            onClick={() => {
              setTarget({ page: returnTo })
              setReturnTo(null)
            }}
          >
            <Icon name="back" />
            Voltar à página {returnTo}
          </button>
        )}
        {selected && (
          // Não deixa o toque nos botões desfazer a seleção.
          <div className="selection-bar" onPointerDown={(event) => event.preventDefault()}>
            {HIGHLIGHT_COLORS.map((name) => (
              <button
                key={name}
                className={`swatch ${name}`}
                aria-label={`Destacar em ${COLOR_LABEL[name]}`}
                title={`Destacar em ${COLOR_LABEL[name]}`}
                onClick={() => highlight(name, { openAfter: false })}
              />
            ))}
            <button onClick={() => highlight(color, { openAfter: true })}>
              <Icon name="edit" />
              Anotar
            </button>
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
