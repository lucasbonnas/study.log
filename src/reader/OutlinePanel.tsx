import { useEffect, useRef, useState } from 'react'
import { readOutline, type OutlineItem, type PdfDocument } from './pdf'

interface Props {
  document: PdfDocument
  /** A página que está sendo lida. */
  page: number
  onGo: (page: number) => void
}

export function OutlinePanel({ document, page: reading, onGo }: Props) {
  const [items, setItems] = useState<OutlineItem[] | null>(null)

  useEffect(() => {
    let closed = false
    readOutline(document)
      .catch(() => [])
      .then((found) => {
        if (!closed) setItems(found)
      })
    return () => {
      closed = true
    }
  }, [document])

  const current = items?.findLastIndex(({ page }) => page !== null && page <= reading)

  const currentItem = useRef<HTMLButtonElement>(null)
  useEffect(() => currentItem.current?.scrollIntoView({ block: 'center' }), [items])

  if (!items) return <p className="muted">Lendo o sumário…</p>
  if (!items.length)
    return <p className="muted">Este PDF não traz sumário. Use a busca ou o número da página.</p>
  return (
    <ul className="list">
      {items.map(({ title, page, level }, index) => (
        <li key={index}>
          <button
            className="list-button"
            ref={index === current ? currentItem : undefined}
            aria-current={index === current || undefined}
            disabled={page === null}
            style={{ paddingLeft: 10 + level * 16 }}
            onClick={() => page && onGo(page)}
          >
            {title}
            {page && <small>Página {page}</small>}
          </button>
        </li>
      ))}
    </ul>
  )
}
