import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Note } from '../domain/types'
import { anchorAt, GAP, layoutPages, offsetOf, pageAt, pageWidth, type Anchor } from './layout'
import { PdfPage } from './PdfPage'
import type { OpenedPdf } from './usePdf'

/** Páginas prontas antes e depois das que aparecem. */
const MARGIN = 1
const NONE: Note[] = []

interface Props {
  opened: OpenedPdf
  zoom: number
  initialPage: number
  /** Um objeto novo a cada pedido de ir para uma página. */
  target: { page: number } | null
  highlights: Note[]
  query: string
  onPageChange: (page: number) => void
  onOpenHighlight: (note: Note) => void
}

export function PageScroller(props: Props) {
  const { opened, zoom, initialPage, target, highlights, query } = props
  const { onPageChange, onOpenHighlight } = props
  const { document: pdf, aspect } = opened
  const scroller = useRef<HTMLDivElement>(null)
  const anchor = useRef<Anchor>({ page: initialPage, fraction: 0 })
  const [size, setSize] = useState({ width: 0, height: 0 })
  const [top, setTop] = useState<number | null>(null)
  const [aspects, setAspects] = useState<Record<number, number>>({})

  const width = pageWidth(size.width, zoom)
  const layout = useMemo(
    () => layoutPages(pdf.numPages, width, aspect, aspects),
    [pdf, width, aspect, aspects],
  )
  const byPage = useMemo(() => Map.groupBy(highlights, (note) => note.page), [highlights])

  useEffect(() => {
    const element = scroller.current!
    const observer = new ResizeObserver(() =>
      setSize({ width: element.clientWidth, height: element.clientHeight }),
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const scrollTo = useCallback(
    (offset: number) => {
      const element = scroller.current!
      element.scrollTop = offset
      setTop(element.scrollTop)
    },
    [setTop],
  )

  // Ao mudar o zoom ou o tamanho, continua no mesmo ponto do texto.
  useLayoutEffect(() => {
    if (size.width) scrollTo(offsetOf(layout, anchor.current))
  }, [layout, size.width, scrollTo])

  const latestLayout = useRef(layout)
  useLayoutEffect(() => {
    latestLayout.current = layout
  }, [layout])
  useEffect(() => {
    if (target) scrollTo(offsetOf(latestLayout.current, { page: target.page, fraction: 0 }) - GAP)
  }, [target, scrollTo])

  const reportAspect = useCallback(
    (page: number, found: number) =>
      setAspects((known) =>
        Math.abs((known[page] ?? aspect) - found) < 0.001 ? known : { ...known, [page]: found },
      ),
    [aspect],
  )

  function handleScroll() {
    const offset = scroller.current!.scrollTop
    anchor.current = anchorAt(layout, offset)
    setTop(offset)
    onPageChange(pageAt(layout, offset + size.height * 0.35))
  }

  const visible: number[] = []
  if (top !== null && size.width) {
    const first = Math.max(1, pageAt(layout, top) - MARGIN)
    const last = Math.min(pdf.numPages, pageAt(layout, top + size.height) + MARGIN)
    for (let page = first; page <= last; page++) visible.push(page)
  }

  return (
    <div className="scroller" ref={scroller} onScroll={handleScroll} tabIndex={0}>
      <div
        className="pages"
        style={{ height: layout.total, width: Math.max(size.width, width + 2 * GAP) }}
      >
        {visible.map((page) => (
          <PdfPage
            key={page}
            document={pdf}
            number={page}
            top={layout.tops[page - 1]!}
            left={Math.max(GAP, (size.width - width) / 2)}
            width={width}
            height={layout.heights[page - 1]!}
            highlights={byPage.get(page) ?? NONE}
            query={query}
            onAspect={reportAspect}
            onOpenHighlight={onOpenHighlight}
          />
        ))}
      </div>
    </div>
  )
}
