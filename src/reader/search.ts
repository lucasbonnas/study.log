import { fold } from '../domain/text'
import type { PdfDocument } from './pdf'

export interface Match {
  page: number
  before: string
  found: string
  after: string
}

export const MAX_MATCHES = 100
/** Letras mostradas em volta do trecho achado, sem cortar palavras. */
const BEFORE = 40
const AFTER = 60
/** Intervalo entre os resultados parciais, em milissegundos. */
const SHOW_EVERY = 200

export function matchIn(page: number, text: string, query: string): Match | undefined {
  const start = fold(text).indexOf(fold(query))
  if (start < 0) return undefined
  const end = start + query.length
  return {
    page,
    before:
      start > BEFORE
        ? '…' + text.slice(start - BEFORE, start).replace(/^\S*\s/, '')
        : text.slice(0, start),
    found: text.slice(start, end),
    after:
      end + AFTER < text.length
        ? text.slice(end, end + AFTER).replace(/\s\S*$/, '') + '…'
        : text.slice(end),
  }
}

const texts = new WeakMap<PdfDocument, Map<number, string>>()

async function textOf(document: PdfDocument, number: number): Promise<string> {
  const pages = texts.get(document) ?? new Map<number, string>()
  texts.set(document, pages)
  const saved = pages.get(number)
  if (saved !== undefined) return saved
  const { items } = await (await document.getPage(number)).getTextContent()
  const text = items
    .map((item) => ('str' in item ? item.str + (item.hasEOL ? ' ' : '') : ''))
    .join('')
    .replace(/\s+/g, ' ')
    .normalize('NFC')
  pages.set(number, text)
  return text
}

/**
 * Primeiro resultado de cada página. Mostra os achados enquanto procura e para quando
 * `isCurrent` deixa de valer.
 */
export async function searchPdf(
  document: PdfDocument,
  query: string,
  isCurrent: () => boolean,
  onFound: (matches: Match[]) => void,
): Promise<Match[] | null> {
  const matches: Match[] = []
  let shownAt = Date.now()
  let shown = 0
  for (let page = 1; page <= document.numPages && matches.length < MAX_MATCHES; page++) {
    const text = await textOf(document, page)
    if (!isCurrent()) return null
    const match = matchIn(page, text, query)
    if (match) matches.push(match)
    if (matches.length > shown && Date.now() - shownAt > SHOW_EVERY) {
      onFound([...matches])
      shown = matches.length
      shownAt = Date.now()
    }
  }
  return matches
}
