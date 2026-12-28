import { toDay } from '../domain/dates'
import { changeKind, NOTE_LABEL } from '../domain/notes'
import type { Note, NoteKind } from '../domain/types'

const KINDS: NoteKind[] = ['note', 'summary', 'question']

interface Props {
  draft: Note
  onChange: (changes: Partial<Note>) => void
  autoFocus?: boolean
}

export function NoteFields({ draft, onChange, autoFocus }: Props) {
  return (
    <div className="form note-fields">
      <label>
        Título
        <input
          value={draft.title}
          placeholder="Opcional"
          onChange={(event) => onChange({ title: event.target.value })}
        />
      </label>
      <label>
        Texto
        <textarea
          className="writing"
          autoFocus={autoFocus}
          value={draft.body}
          placeholder="Aceita Markdown: **negrito**, listas com -, `código`"
          onChange={(event) => onChange({ body: event.target.value })}
        />
      </label>
      {draft.kind !== 'highlight' && (
        <div className="segments" role="group" aria-label="Tipo">
          {KINDS.map((kind) => (
            <button
              key={kind}
              type="button"
              aria-pressed={draft.kind === kind}
              onClick={() => onChange(changeKind(draft, kind, toDay(new Date())))}
            >
              {NOTE_LABEL[kind]}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
