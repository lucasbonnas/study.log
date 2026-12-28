import { useEffect, useState } from 'react'
import { FileError, useFiles } from '../data/fileStore'
import type { PdfDocument } from './pdf'
import { clampPage } from './layout'
import { openPdf } from './pdf'

export interface OpenedPdf {
  document: PdfDocument
  /** Altura dividida pela largura da página em que o livro abriu. */
  aspect: number
}

const explain = (error: unknown) => {
  if (error instanceof FileError) return error.message
  if (error instanceof Error && error.name === 'PasswordException')
    return 'Este PDF tem senha. Envie uma versão sem senha.'
  if (error instanceof Error && error.name === 'InvalidPDFException')
    return 'Este PDF está danificado. Tente enviar o arquivo de novo.'
  return 'Não consegui abrir o PDF. Confira a conexão e tente de novo.'
}

export function usePdf(fileId: string, startPage: number) {
  const files = useFiles()
  const [opened, setOpened] = useState<OpenedPdf | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let closed = false
    let task: ReturnType<typeof openPdf> | undefined

    const fail = (reason: unknown) => {
      if (!closed) setError(explain(reason))
    }

    async function open() {
      const source = await files.open(fileId)
      if (closed) return
      task = openPdf(source, fail)
      const document = await task.promise
      const first = clampPage(startPage, document.numPages)
      const { width, height } = (await document.getPage(first)).getViewport({ scale: 1 })
      if (!closed) setOpened({ document, aspect: height / width })
    }

    open().catch(fail)
    return () => {
      closed = true
      void task?.destroy()
    }
  }, [files, fileId, startPage])

  return { opened, error }
}
