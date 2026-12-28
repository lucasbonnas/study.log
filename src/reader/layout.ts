export const GAP = 12
export const MAX_WIDTH = 860

export interface PageLayout {
  width: number
  tops: number[]
  heights: number[]
  total: number
}

/** Posição de um ponto dentro do documento, que continua válida quando o zoom muda. */
export interface Anchor {
  page: number
  /** 0 é o topo da página; 1, o fim. */
  fraction: number
}

export const pageWidth = (available: number, zoom: number) =>
  Math.max(200, Math.min(MAX_WIDTH, available - 2 * GAP) * zoom)

/** Calcula a posição de todas as páginas sem precisar desenhar nenhuma. */
export function layoutPages(
  count: number,
  width: number,
  baseAspect: number,
  aspects: Record<number, number>,
): PageLayout {
  const tops: number[] = []
  const heights: number[] = []
  let total = GAP
  for (let page = 1; page <= count; page++) {
    const height = width * (aspects[page] ?? baseAspect)
    tops.push(total)
    heights.push(height)
    total += height + GAP
  }
  return { width, tops, heights, total }
}

/** A página que ocupa a altura `y`. */
export function pageAt({ tops }: PageLayout, y: number): number {
  let low = 0
  let high = tops.length - 1
  while (low < high) {
    const middle = Math.ceil((low + high) / 2)
    if (tops[middle]! <= y) low = middle
    else high = middle - 1
  }
  return low + 1
}

export function anchorAt(layout: PageLayout, y: number): Anchor {
  const page = pageAt(layout, y)
  return { page, fraction: (y - layout.tops[page - 1]!) / layout.heights[page - 1]! }
}

export const offsetOf = ({ tops, heights }: PageLayout, { page, fraction }: Anchor) =>
  tops[page - 1]! + heights[page - 1]! * fraction

export const clampPage = (page: number, count: number) =>
  Math.min(count, Math.max(1, Math.round(page) || 1))
