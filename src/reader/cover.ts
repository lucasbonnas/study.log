import type { PdfDocument } from './pdf'

const WIDTH = 360

/** Desenha a primeira página em miniatura e devolve a imagem como texto, pronta para salvar. */
export async function renderCover(pdf: PdfDocument) {
  const page = await pdf.getPage(1)
  const viewport = page.getViewport({ scale: WIDTH / page.getViewport({ scale: 1 }).width })
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(viewport.width)
  canvas.height = Math.round(viewport.height)
  await page.render({ canvas, viewport }).promise
  return canvas.toDataURL('image/jpeg', 0.82)
}
