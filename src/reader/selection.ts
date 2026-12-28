import { toPageRects, type Rect } from './highlights'

export interface SelectedText {
  page: number
  quote: string
  rects: Rect[]
}

const pageOf = (node: Node | null) =>
  (node instanceof Element ? node : node?.parentElement)?.closest<HTMLElement>('[data-page]')

/** O texto selecionado no PDF. Se passar de uma página, marca só a primeira. */
export function readSelection(): SelectedText | null {
  const selection = document.getSelection()
  if (!selection || selection.isCollapsed || !selection.rangeCount) return null
  const range = selection.getRangeAt(0)
  const page = pageOf(range.startContainer)
  const quote = selection.toString().replace(/\s+/g, ' ').trim()
  if (!page || !quote) return null
  const bounds = page.getBoundingClientRect()
  const inside = [...range.getClientRects()].filter(
    ({ top, bottom }) => top < bounds.bottom && bottom > bounds.top,
  )
  return { page: Number(page.dataset.page), quote, rects: toPageRects(inside, bounds) }
}
