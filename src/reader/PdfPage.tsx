import { TextLayer } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { memo, useEffect, useRef, useState, type MouseEvent } from 'react'
import { fold } from '../domain/text'
import type { Note } from '../domain/types'
import { highlightAt } from './highlights'
import { pageOfLink, readLinks, type PageLink } from './links'
import type { PdfDocument } from './pdf'

/** Acima disso, o Safari do iPhone deixa a página em branco. */
const MAX_PIXELS = 16_000_000
/** Espera o zoom parar para desenhar de novo; até lá, estica o desenho anterior. */
const REDRAW_AFTER = 150

interface Props {
  document: PdfDocument
  number: number
  top: number
  left: number
  width: number
  height: number
  highlights: Note[]
  query: string
  onAspect: (page: number, aspect: number) => void
  onOpenHighlight: (note: Note) => void
  onGo: (page: number) => void
}

export const PdfPage = memo(function PdfPage(props: Props) {
  const { document: pdf, number, top, left, width, height, highlights, query } = props
  const { onAspect, onOpenHighlight, onGo } = props
  const canvasHost = useRef<HTMLDivElement>(null)
  const textHost = useRef<HTMLDivElement>(null)
  const [drawn, setDrawn] = useState(0)
  const [failed, setFailed] = useState(false)
  const [links, setLinks] = useState<PageLink[]>([])

  useEffect(() => {
    let cancelled = false
    let stop = () => {}

    async function draw() {
      const page = await pdf.getPage(number)
      if (cancelled) return
      const natural = page.getViewport({ scale: 1 })
      onAspect(number, natural.height / natural.width)

      const scale = width / natural.width
      const viewport = page.getViewport({ scale })
      const density = Math.min(
        2.5,
        window.devicePixelRatio || 1,
        Math.sqrt(MAX_PIXELS / (viewport.width * viewport.height)),
      )
      const canvas = document.createElement('canvas')
      const sharp = page.getViewport({ scale: scale * density })
      canvas.width = Math.floor(sharp.width)
      canvas.height = Math.floor(sharp.height)
      const task = page.render({ canvas, viewport: sharp })
      stop = () => task.cancel()
      await task.promise
      if (cancelled) return
      canvasHost.current!.replaceChildren(canvas)

      const layer = document.createElement('div')
      layer.className = 'textLayer'
      layer.style.setProperty('--total-scale-factor', String(scale))
      textHost.current!.replaceChildren(layer)
      const text = new TextLayer({
        textContentSource: page.streamTextContent(),
        container: layer,
        viewport,
      })
      stop = () => text.cancel()
      await text.render()
      if (cancelled) return
      // Sem isto, arrastar por uma área vazia seleciona a página inteira.
      const end = document.createElement('div')
      end.className = 'endOfContent'
      layer.append(end)
      setDrawn((count) => count + 1)
    }

    const redrawing = Boolean(canvasHost.current!.firstChild)
    // O texto invisível antigo não acompanha o tamanho novo.
    textHost.current!.replaceChildren()
    const timeout = setTimeout(
      () =>
        void draw().catch(() => {
          if (!cancelled) setFailed(true)
        }),
      redrawing ? REDRAW_AFTER : 0,
    )
    return () => {
      cancelled = true
      clearTimeout(timeout)
      stop()
    }
  }, [pdf, number, width, onAspect])

  useEffect(() => {
    let closed = false
    pdf
      .getPage(number)
      .then(readLinks)
      .then((found) => {
        if (!closed) setLinks(found)
      })
      .catch(() => {})
    return () => {
      closed = true
    }
  }, [pdf, number])

  useEffect(() => {
    const wanted = fold(query.trim())
    textHost.current?.querySelectorAll('.textLayer span').forEach((span) => {
      span.classList.toggle('hit', wanted.length > 1 && fold(span.textContent).includes(wanted))
    })
  }, [query, drawn])

  function openHighlight(event: MouseEvent<HTMLDivElement>) {
    if (!document.getSelection()?.isCollapsed) return
    const bounds = event.currentTarget.getBoundingClientRect()
    const note = highlightAt(
      highlights,
      (event.clientX - bounds.left) / bounds.width,
      (event.clientY - bounds.top) / bounds.height,
    )
    if (note) onOpenHighlight(note)
  }

  return (
    <div
      className="pdf-page"
      data-page={number}
      style={{ top, left, width, height }}
      onClick={openHighlight}
      onPointerDown={() => textHost.current?.classList.add('selecting')}
      onPointerUp={() => textHost.current?.classList.remove('selecting')}
    >
      <div ref={canvasHost} className="pdf-canvas" />
      {highlights.flatMap((note) =>
        (note.highlightRects ?? []).map(([x, y, w, h], index) => (
          <i
            key={`${note.id}-${index}`}
            className={`highlight ${note.highlightColor ?? 'yellow'}`}
            style={{
              left: `${x * 100}%`,
              top: `${y * 100}%`,
              width: `${w * 100}%`,
              height: `${h * 100}%`,
            }}
          />
        )),
      )}
      <div ref={textHost} />
      {links.map((link, index) => {
        const { left, top, width, height, url } = link
        const style = {
          left: `${left}%`,
          top: `${top}%`,
          width: `${width}%`,
          height: `${height}%`,
        }
        return url ? (
          <a
            key={index}
            className="pdf-link"
            style={style}
            href={url}
            title={url}
            aria-label={url}
            target="_blank"
            rel="noopener noreferrer"
          />
        ) : (
          <button
            key={index}
            className="pdf-link"
            style={style}
            aria-label="Ir para a parte citada"
            onClick={(event) => {
              event.stopPropagation()
              void pageOfLink(pdf, link).then((page) => page && onGo(page))
            }}
          />
        )
      })}
      {failed && <p className="page-error">Não consegui mostrar esta página.</p>}
    </div>
  )
})
