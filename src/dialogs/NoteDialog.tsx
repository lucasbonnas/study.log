import { useState } from 'react'
import { Link } from 'react-router'
import { Dialog } from '../components/Dialog'
import { Markdown } from '../components/Markdown'
import { useStudy } from '../data/StudyContext'
import { useNoteDraft } from '../data/useNoteDraft'
import { formatDay, toDay } from '../domain/dates'
import { changeKind, NO_REVIEW, NOTE_LABEL, noteOrigin, reviewStart } from '../domain/notes'
import { sortedSubjects } from '../domain/trails'
import type { Note, NoteKind } from '../domain/types'

const KINDS: NoteKind[] = ['note', 'summary', 'question']

interface Props {
  /** Sem uma nota, começa uma nova com os valores de `start`. */
  note?: Note
  start?: Partial<Note>
  onClose: () => void
}

export function NoteDialog({ note, start, onClose }: Props) {
  const { data, remove } = useStudy()
  const { draft, change, save, failed, dirty, isStored } = useNoteDraft(note, start)
  const [writing, setWriting] = useState(!note)
  const [confirming, setConfirming] = useState(false)
  const today = toDay(new Date())

  async function close() {
    if (await save()) onClose()
  }

  async function deleteNote() {
    await save()
    onClose()
    void remove('notes', draft.id)
  }

  return (
    <Dialog
      title={writing ? (note ? 'Editar nota' : 'Nova nota') : draft.title || NOTE_LABEL[draft.kind]}
      onClose={() => void close()}
    >
      {failed && (
        <div role="alert">
          <p>Não consegui salvar. Seu texto continua aqui; confira a conexão e feche de novo.</p>
          <button className="danger" onClick={onClose}>
            Fechar sem salvar
          </button>
        </div>
      )}
      {draft.quote && <blockquote>{draft.quote}</blockquote>}
      {writing ? (
        <div className="form">
          <label>
            Título
            <input
              value={draft.title}
              placeholder="Opcional"
              onChange={(event) => change({ title: event.target.value })}
            />
          </label>
          <label>
            Texto
            <textarea
              className="writing"
              autoFocus
              value={draft.body}
              placeholder="Aceita Markdown: **negrito**, listas com -, `código`"
              onChange={(event) => change({ body: event.target.value })}
            />
          </label>
          {draft.kind !== 'highlight' && (
            <div className="segments" role="group" aria-label="Tipo">
              {KINDS.map((kind) => (
                <button
                  key={kind}
                  aria-pressed={draft.kind === kind}
                  onClick={() => change(changeKind(draft, kind, today))}
                >
                  {NOTE_LABEL[kind]}
                </button>
              ))}
            </div>
          )}
          {!draft.lessonId && !draft.bookId && (
            <label>
              Tema
              <select
                value={draft.subjectId ?? ''}
                onChange={(event) => change({ subjectId: event.target.value || null })}
              >
                <option value="">Nenhum</option>
                {sortedSubjects(data).map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.title}
                  </option>
                ))}
              </select>
            </label>
          )}
          <p className="muted" role="status">
            {dirty ? 'Salvando…' : isStored ? 'Salvo' : 'A nota se salva sozinha.'}
          </p>
        </div>
      ) : (
        <>
          <p className="muted">
            {NOTE_LABEL[draft.kind]}, {noteOrigin(data, draft)}
            {draft.page && draft.bookId && (
              <>
                {', '}
                <Link
                  to={`/biblioteca/${draft.bookId}?p=${draft.page}`}
                  onClick={() => void close()}
                >
                  página {draft.page}
                </Link>
              </>
            )}
          </p>
          <Markdown text={draft.body} />
          <label className="check">
            <input
              type="checkbox"
              checked={draft.reviewDue !== null}
              onChange={(event) => change(event.target.checked ? reviewStart(today) : NO_REVIEW)}
            />
            <span>
              Revisar esta nota
              {draft.reviewDue && <small>Próxima em {formatDay(draft.reviewDue)}</small>}
            </span>
          </label>
          <div className="row start">
            <button className="primary" onClick={() => setWriting(true)}>
              Editar
            </button>
            {draft.kind === 'question' && (
              <button onClick={() => change({ resolved: !draft.resolved })}>
                {draft.resolved ? 'Reabrir dúvida' : 'Marcar como resolvida'}
              </button>
            )}
            <button onClick={() => change({ pinned: !draft.pinned })}>
              {draft.pinned ? 'Desafixar' : 'Fixar'}
            </button>
            <button
              className="danger"
              onClick={() => (confirming ? void deleteNote() : setConfirming(true))}
            >
              {confirming ? 'Confirmar exclusão' : 'Excluir'}
            </button>
          </div>
        </>
      )}
    </Dialog>
  )
}
