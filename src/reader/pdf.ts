import {
  getDocument,
  GlobalWorkerOptions,
  PDFDataRangeTransport,
  PDFWorker,
  type PDFDocumentProxy,
} from 'pdfjs-dist/legacy/build/pdf.mjs'
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
import type { RemoteFile } from '../data/remoteFile'

GlobalWorkerOptions.workerSrc = workerUrl

/** Carrega junto com o leitor e serve para todos os livros abertos. */
const worker = new PDFWorker()

export type PdfDocument = PDFDocumentProxy

const asset = (folder: string) => new URL(`/pdfjs/${folder}/`, window.location.origin).href

const RETRY = 3000

/** Entrega ao PDF.js só os trechos que ele pede. */
class RemoteTransport extends PDFDataRangeTransport {
  private closed = false

  constructor(
    private file: RemoteFile,
    private onFailure: (reason: unknown) => void,
  ) {
    super(file.size, null)
  }

  /** Sem conexão, tenta até conseguir: o PDF.js não pede o mesmo trecho de novo. */
  override async requestDataRange(begin: number, end: number) {
    while (!this.closed) {
      try {
        const bytes = await this.file.read(begin, end)
        if (!this.closed) this.onDataRange(begin, bytes)
        return
      } catch (reason) {
        if (!this.closed) this.onFailure(reason)
        await new Promise((resolve) => setTimeout(resolve, RETRY))
      }
    }
  }

  override abort() {
    this.closed = true
  }
}

export const openPdf = (source: ArrayBuffer | RemoteFile, onFailure: (reason: unknown) => void) =>
  getDocument({
    ...(source instanceof ArrayBuffer
      ? { data: source }
      : { range: new RemoteTransport(source, onFailure) }),
    // Quem completa o download é o RemoteFile.
    worker,
    disableAutoFetch: true,
    disableStream: true,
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

export async function pageOfDestination(
  document: PdfDocument,
  destination: string | unknown[] | null,
): Promise<number | null> {
  try {
    const target =
      typeof destination === 'string' ? await document.getDestination(destination) : destination
    return target ? (await document.getPageIndex(target[0] as never)) + 1 : null
  } catch {
    return null
  }
}

export async function readOutline(document: PdfDocument): Promise<OutlineItem[]> {
  type Nodes = Awaited<ReturnType<PdfDocument['getOutline']>>
  const items: OutlineItem[] = []

  async function walk(nodes: Nodes, level: number) {
    for (const node of nodes ?? []) {
      items.push({ title: node.title, page: await pageOfDestination(document, node.dest), level })
      if (level < MAX_LEVEL) await walk(node.items, level + 1)
    }
  }

  await walk(await document.getOutline(), 0)
  return items
}
