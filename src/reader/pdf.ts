import {
  getDocument,
  GlobalWorkerOptions,
  type PDFDocumentProxy,
} from 'pdfjs-dist/legacy/build/pdf.mjs'
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'

GlobalWorkerOptions.workerSrc = workerUrl

export type PdfDocument = PDFDocumentProxy

const asset = (folder: string) => new URL(`/pdfjs/${folder}/`, window.location.origin).href

export const openPdf = (data: ArrayBuffer) =>
  getDocument({
    data,
    cMapUrl: asset('cmaps'),
    standardFontDataUrl: asset('standard_fonts'),
    wasmUrl: asset('wasm'),
    iccUrl: asset('iccs'),
  })

export interface OutlineItem {
  title: string
  page: number | null
  level: number
}

const MAX_LEVEL = 2

export async function readOutline(document: PdfDocument): Promise<OutlineItem[]> {
  type Nodes = Awaited<ReturnType<PdfDocument['getOutline']>>
  const items: OutlineItem[] = []

  async function pageOf(destination: string | unknown[] | null): Promise<number | null> {
    try {
      const target =
        typeof destination === 'string' ? await document.getDestination(destination) : destination
      return target ? (await document.getPageIndex(target[0] as never)) + 1 : null
    } catch {
      return null
    }
  }

  async function walk(nodes: Nodes, level: number) {
    for (const node of nodes ?? []) {
      items.push({ title: node.title, page: await pageOf(node.dest), level })
      if (level < MAX_LEVEL) await walk(node.items, level + 1)
    }
  }

  await walk(await document.getOutline(), 0)
  return items
}
