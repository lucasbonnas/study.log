import { pageOfDestination, type PdfDocument } from './pdf'

export interface PageLink {
  /** Em porcentagem da página. */
  left: number
  top: number
  width: number
  height: number
  url: string | null
  destination: string | unknown[] | null
}

type PdfPageProxy = Awaited<ReturnType<PdfDocument['getPage']>>

/** Os links da página: endereços na internet e saltos para outra parte do livro. */
export async function readLinks(page: PdfPageProxy): Promise<PageLink[]> {
  const viewport = page.getViewport({ scale: 1 })
  const annotations = (await page.getAnnotations()) as {
    subtype: string
    rect: [number, number, number, number]
    url?: string
    dest?: string | unknown[]
  }[]
  return annotations
    .filter(({ subtype, url, dest }) => subtype === 'Link' && (url || dest))
    .map(({ rect, url, dest }) => {
      const [ax, ay] = viewport.convertToViewportPoint(rect[0], rect[1]) as [number, number]
      const [bx, by] = viewport.convertToViewportPoint(rect[2], rect[3]) as [number, number]
      return {
        left: (Math.min(ax, bx) / viewport.width) * 100,
        top: (Math.min(ay, by) / viewport.height) * 100,
        width: (Math.abs(ax - bx) / viewport.width) * 100,
        height: (Math.abs(ay - by) / viewport.height) * 100,
        url: url && /^(https?|mailto):/.test(url) ? url : null,
        destination: dest ?? null,
      }
    })
    .filter(({ url, destination }) => url || destination)
}

export const pageOfLink = (document: PdfDocument, { destination }: PageLink) =>
  pageOfDestination(document, destination)
