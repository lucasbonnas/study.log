import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Dialog } from '../components/Dialog'
import { DownloadPdf } from '../components/DownloadPdf'
import { Icon } from '../components/Icon'
import { RecordForm, type Values } from '../components/RecordForm'
import { checkPdf, FileError, useFiles } from '../data/fileStore'
import { useStudy } from '../data/StudyContext'
import { titleFromFile } from '../domain/books'
import { sortedSubjects } from '../domain/trails'
import type { Book } from '../domain/types'

export function BookDialog({ book, onClose }: { book?: Book; onClose: () => void }) {
  const { data, insert, update, remove } = useStudy()
  const files = useFiles()
  const navigate = useNavigate()
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState(book?.title ?? '')
  const [status, setStatus] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)

  async function choose(chosen: File | undefined) {
    setProblem(null)
    setFile(null)
    if (!chosen) return
    const invalid = await checkPdf(chosen)
    if (invalid) return setProblem(invalid)
    setFile(chosen)
    if (!title) setTitle(titleFromFile(chosen.name))
  }

  async function save({ author, url, subjectId, currentPage, totalPages }: Values) {
    if (problem) return problem
    const fields = {
      title: title.trim(),
      author: author!,
      url: url || null,
      subjectId: subjectId || null,
      ...(currentPage !== undefined && {
        currentPage: Number(currentPage),
        totalPages: Number(totalPages),
      }),
    }
    const oldFileId = book?.fileId ?? null
    let fileId = oldFileId
    if (file) {
      try {
        fileId = await files.upload(file, (percent) => setStatus(`Enviando: ${percent}%`))
      } catch (error) {
        return error instanceof FileError
          ? error.message
          : 'O PDF não foi enviado. Confira a conexão e tente de novo.'
      } finally {
        setStatus(null)
      }
    }
    const id = book?.id ?? crypto.randomUUID()
    const saved = book
      ? await update('books', id, {
          ...fields,
          fileId,
          // O leitor cria a capa do PDF novo ao abrir.
          ...(file && { cover: null }),
        })
      : await insert('books', {
          currentPage: 0,
          totalPages: 0,
          ...fields,
          id,
          fileId,
          cover: null,
          lastOpenedAt: null,
          createdAt: new Date().toISOString(),
        })
    if (!saved) {
      if (file && fileId) await files.remove(fileId).catch(() => {})
      return 'Não foi salvo. Tente de novo.'
    }
    // Se o PDF trocado não sair agora, só ocupa espaço: o livro já usa o novo.
    if (file && oldFileId) await files.remove(oldFileId).catch(() => {})
    onClose()
    if (file) await navigate(`/biblioteca/${id}`)
  }

  async function deleteBook() {
    if (book!.fileId) {
      setStatus('Excluindo o PDF…')
      try {
        await files.remove(book!.fileId)
      } catch {
        setStatus(null)
        setProblem('Não consegui excluir o PDF. Tente de novo.')
        return
      }
    }
    onClose()
    void remove('books', book!.id)
  }

  return (
    // Fechar no meio do envio deixaria a pessoa sem saber se deu certo.
    <Dialog title={book ? 'Editar livro' : 'Adicionar livro'} onClose={() => !status && onClose()}>
      <RecordForm onSubmit={save} onDelete={book && (() => void deleteBook())}>
        <label className="file">
          <Icon name="upload" />
          {file?.name ?? (book?.fileId ? 'Trocar o PDF' : 'PDF: escolha ou arraste o arquivo')}
          <small>
            {book?.fileId
              ? 'O resumo e as notas continuam no livro'
              : file
                ? 'Toque para trocar'
                : 'Até 100 MB'}
          </small>
          <input
            type="file"
            accept="application/pdf,.pdf"
            onChange={(event) => void choose(event.target.files?.[0])}
          />
        </label>
        {book?.fileId && <DownloadPdf book={book} fileId={book.fileId} />}
        <label>
          Título
          <input
            required
            maxLength={300}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
        <label>
          Autor
          <input name="author" defaultValue={book?.author} />
        </label>
        <label>
          Trilha
          <select name="subjectId" defaultValue={book?.subjectId ?? ''}>
            <option value="">Nenhuma</option>
            {sortedSubjects(data).map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Link
          <input
            name="url"
            type="url"
            pattern="https://.+"
            placeholder="https://"
            defaultValue={book?.url ?? ''}
          />
        </label>
        {book && !book.fileId && (
          <div className="columns">
            <label>
              Página atual
              <input name="currentPage" type="number" min={0} defaultValue={book.currentPage} />
            </label>
            <label>
              Total de páginas
              <input name="totalPages" type="number" min={0} defaultValue={book.totalPages} />
            </label>
          </div>
        )}
        {problem && <p role="alert">{problem}</p>}
        {status && <p role="status">{status}</p>}
      </RecordForm>
    </Dialog>
  )
}
