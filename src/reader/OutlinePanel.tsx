import { useEffect, useState } from 'react'
import { readOutline, type OutlineItem, type PdfDocument } from './pdf'

interface Props {
  document: PdfDocument
  onGo: (page: number) => void
}

export function OutlinePanel({ document, onGo }: Props) {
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

  if (!items) return <p className="muted">Lendo o sumário…</p>
  if (!items.length)
    return <p className="muted">Este PDF não traz sumário. Use a busca ou o número da página.</p>
  return (
    <ul className="list">
      {items.map(({ title, page, level }, index) => (
        <li key={index}>
          <button
            className="list-button"
            disabled={page === null}
            style={{ paddingLeft: level * 16 }}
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
