import { useEffect, useRef, useState } from 'react'
import { Icon } from '../components/Icon'
import { ancestorsOf, currentItem, hasChildren } from './outline'
import type { OutlineItem } from './pdf'

interface Props {
  /** `null` enquanto o sumário é lido. */
  items: OutlineItem[] | null
  /** A página que está sendo lida. */
  page: number
  onGo: (page: number) => void
}

export function OutlinePanel({ items, page: reading, onGo }: Props) {
  // Só o capítulo da vez começa aberto. Guarda o que a pessoa abriu ou fechou.
  const [toggled, setToggled] = useState<Record<number, boolean>>({})
  const current = items ? currentItem(items, reading) : -1

  const currentRow = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    currentRow.current?.scrollIntoView({ block: 'center' })
  }, [items])

  if (!items) return <p className="muted">Lendo o sumário…</p>
  if (!items.length)
    return <p className="muted">Este PDF não traz sumário. Use a busca ou o número da página.</p>

  const around = new Set([current, ...ancestorsOf(items, current)])
  const isOpen = (index: number) => toggled[index] ?? around.has(index)

  return (
    <ul className="list outline">
      {items.map(({ title, page, level }, index) => {
        if (!ancestorsOf(items, index).every(isOpen)) return null
        return (
          <li key={index} data-level={level} style={{ paddingLeft: level * 14 }}>
            {hasChildren(items, index) ? (
              <button
                className="icon-button"
                aria-label={`Seções de ${title}`}
                aria-expanded={isOpen(index)}
                onClick={() => setToggled({ ...toggled, [index]: !isOpen(index) })}
              >
                <Icon name="next" />
              </button>
            ) : (
              <span />
            )}
            <button
              className="list-button"
              ref={index === current ? currentRow : undefined}
              aria-current={index === current || undefined}
              disabled={page === null}
              onClick={() => page && onGo(page)}
            >
              <span>{title}</span>
              {page && <small>{page}</small>}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
