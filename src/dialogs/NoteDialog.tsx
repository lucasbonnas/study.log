import { useState } from 'react'
import { Link } from 'react-router'
import { Dialog } from '../components/Dialog'
import { ConfirmButton } from '../components/ConfirmButton'
import { Icon } from '../components/Icon'
import { Markdown } from '../components/Markdown'
import { NoteFields } from '../components/NoteFields'
import { useStudy } from '../data/StudyContext'
import { useNoteDraft } from '../data/useNoteDraft'
import { formatDay, toDay } from '../domain/dates'
import { NO_REVIEW, NOTE_LABEL, noteOrigin, reviewStart } from '../domain/notes'
import { sortedSubjects } from '../domain/trails'
import type { Note } from '../domain/types'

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
          <NoteFields draft={draft} onChange={change} autoFocus />
          {!draft.lessonId && !draft.bookId && (
            <label>
              Trilha
              <select
                value={draft.subjectId ?? ''}
                onChange={(event) => change({ subjectId: event.target.value || null })}
              >
                <option value="">Nenhuma</option>
                {sortedSubjects(data).map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.title}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="row form-actions">
            <p className="muted" role="status">
              {dirty ? 'Salvando…' : isStored ? 'Salvo' : 'A nota se salva sozinha.'}
            </p>
            <button className="primary" onClick={() => void close()}>
              Pronto
            </button>
          </div>
        </div>
      ) : (
        <>
          <p className="muted">
            {NOTE_LABEL[draft.kind]},{' '}
            {draft.lessonId ? (
              <Link to={`/trilhas/aula/${draft.lessonId}`} onClick={() => void close()}>
                {noteOrigin(data, draft)}
              </Link>
            ) : (
              noteOrigin(data, draft)
            )}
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
                {draft.resolved ? 'Reabrir' : 'Resolver'}
              </button>
            )}
            <span className="note-actions">
              <button
                className="icon-button"
                aria-label="Fixar"
                title={draft.pinned ? 'Desafixar' : 'Fixar'}
                aria-pressed={draft.pinned}
                onClick={() => change({ pinned: !draft.pinned })}
              >
                <Icon name="pin" />
              </button>
              <ConfirmButton onConfirm={() => void deleteNote()} />
            </span>
          </div>
        </>
      )}
    </Dialog>
  )
}
