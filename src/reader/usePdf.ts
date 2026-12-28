import { useEffect, useState } from 'react'
import { FileError, useFiles } from '../data/fileStore'
import type { PdfDocument } from './pdf'
import { openPdf } from './pdf'

export interface OpenedPdf {
  document: PdfDocument
  /** Altura dividida pela largura da primeira página. */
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

export function usePdf(fileId: string) {
  const files = useFiles()
  const [opened, setOpened] = useState<OpenedPdf | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let closed = false
    let task: ReturnType<typeof openPdf> | undefined

    async function open() {
      const bytes = await files.download(fileId)
      if (closed) return
      task = openPdf(bytes)
      const document = await task.promise
      const { width, height } = (await document.getPage(1)).getViewport({ scale: 1 })
      if (!closed) setOpened({ document, aspect: height / width })
    }

    open().catch((reason: unknown) => {
      if (!closed) setError(explain(reason))
    })
    return () => {
      closed = true
      void task?.destroy()
    }
  }, [files, fileId])

  return { opened, error }
}
