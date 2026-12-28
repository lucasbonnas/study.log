import type { Note } from '../domain/types'

/** [x, y, largura, altura], de 0 a 1 em relação à página. */
export type Rect = [number, number, number, number]

interface Box {
  left: number
  top: number
  width: number
  height: number
}

const round = (value: number) => Math.round(value * 10000) / 10000

/**
 * Transforma os retângulos da seleção em um por linha de texto, presos aos limites da página.
 * O navegador devolve vários por linha, e às vezes repetidos.
 */
export function toPageRects(boxes: Box[], page: Box): Rect[] {
  const lines: Box[] = []
  const sorted = boxes
    .filter(({ width, height }) => width > 1 && height > 1 && height < page.height * 0.3)
    .toSorted((a, b) => a.top - b.top || a.left - b.left)

  for (const box of sorted) {
    const middle = box.top + box.height / 2
    const line = lines.find(
      (other) =>
        middle > other.top &&
        middle < other.top + other.height &&
        // Um espaço grande separa colunas, que não devem virar um destaque só.
        box.left <= other.left + other.width + 2 * box.height &&
        other.left <= box.left + box.width + 2 * box.height,
    )
    if (!line) {
      lines.push({ left: box.left, top: box.top, width: box.width, height: box.height })
      continue
    }
    const right = Math.max(line.left + line.width, box.left + box.width)
    const bottom = Math.max(line.top + line.height, box.top + box.height)
    line.left = Math.min(line.left, box.left)
    line.top = Math.min(line.top, box.top)
    line.width = right - line.left
    line.height = bottom - line.top
  }

  const limit = (value: number) => Math.min(1, Math.max(0, value))
  return lines
    .map(({ left, top, width, height }): Rect => {
      const x = limit((left - page.left) / page.width)
      const y = limit((top - page.top) / page.height)
      const right = limit((left + width - page.left) / page.width)
      const bottom = limit((top + height - page.top) / page.height)
      return [round(x), round(y), round(right - x), round(bottom - y)]
    })
    .filter(([, , width, height]) => width > 0 && height > 0)
}

export const highlightAt = (highlights: Note[], x: number, y: number): Note | undefined =>
  highlights.findLast((note) =>
    note.highlightRects?.some(
      ([left, top, width, height]) =>
        x >= left && x <= left + width && y >= top && y <= top + height,
    ),
  )
