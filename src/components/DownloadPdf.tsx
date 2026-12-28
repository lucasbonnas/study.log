import { useState } from 'react'
import { FileError, useFiles } from '../data/fileStore'
import { fileNameOf } from '../domain/books'
import type { Book } from '../domain/types'
import { Icon } from './Icon'

/** Lê aos poucos para mostrar o andamento. */
const STEP = 2 * 1024 * 1024
/** Tempo para o navegador começar a salvar antes de soltar o arquivo da memória. */
const RELEASE_AFTER = 60_000

function save(content: Blob, name: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(content)
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), RELEASE_AFTER)
}

export function DownloadPdf({ book, fileId }: { book: Book; fileId: string }) {
  const files = useFiles()
  const [percent, setPercent] = useState<number | null>(null)
  const [problem, setProblem] = useState<string | null>(null)

  async function download() {
    setProblem(null)
    setPercent(0)
    try {
      const source = await files.open(fileId)
      const parts: BlobPart[] = []
      if (source instanceof ArrayBuffer) parts.push(source)
      else
        for (let begin = 0; begin < source.size; begin += STEP) {
          const end = Math.min(source.size, begin + STEP)
          parts.push((await source.read(begin, end)) as Uint8Array<ArrayBuffer>)
          setPercent(Math.round((end / source.size) * 100))
        }
      save(new Blob(parts, { type: 'application/pdf' }), fileNameOf(book))
    } catch (error) {
      setProblem(
        error instanceof FileError
          ? error.message
          : 'Não consegui baixar o PDF. Confira a conexão e tente de novo.',
      )
    } finally {
      setPercent(null)
    }
  }

  return (
    <>
      <button type="button" disabled={percent !== null} onClick={() => void download()}>
        <Icon name="download" />
        {percent === null ? 'Baixar PDF' : `Baixando: ${percent}%`}
      </button>
      {problem && <p role="alert">{problem}</p>}
    </>
  )
}
