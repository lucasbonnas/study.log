import type { OutlineItem } from './pdf'

export interface Chapter {
  title: string
  /** Páginas que ainda faltam depois da atual. */
  left: number
}

/** O último item do sumário que começa até a página lida. */
export const currentItem = (items: OutlineItem[], page: number) =>
  items.findLastIndex((item) => item.page !== null && item.page <= page)

/** O capítulo da página, pelo primeiro nível do sumário. */
export function chapterAt(items: OutlineItem[], page: number, total: number): Chapter | null {
  const chapters = items.filter((item) => item.level === 0 && item.page !== null)
  const index = currentItem(chapters, page)
  const chapter = chapters[index]
  if (!chapter) return null
  const end = (chapters[index + 1]?.page ?? total + 1) - 1
  return { title: chapter.title, left: Math.max(0, end - page) }
}

/** Os itens que contêm este, do mais próximo ao mais alto. */
export function ancestorsOf(items: OutlineItem[], index: number): number[] {
  const ancestors: number[] = []
  let level = items[index]?.level ?? 0
  for (let i = index - 1; i >= 0 && level > 0; i--)
    if (items[i]!.level < level) {
      ancestors.push(i)
      level = items[i]!.level
    }
  return ancestors
}

export const hasChildren = (items: OutlineItem[], index: number) =>
  (items[index + 1]?.level ?? 0) > items[index]!.level
