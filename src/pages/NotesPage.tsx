import { useState } from 'react'
import { useNavigate } from 'react-router'
import { EmptyState } from '../components/EmptyState'
import { Icon } from '../components/Icon'
import { themed } from '../components/theme'
import { usePageTitle } from '../components/usePageTitle'
import { useStudy } from '../data/StudyContext'
import { NoteDialog } from '../dialogs/NoteDialog'
import { toDay } from '../domain/dates'
import {
  bookSummary,
  changeKind,
  dueNotes,
  filterNotes,
  groupBySubject,
  NOTE_LABEL,
  noteOrigin,
  noteTitle,
  plainText,
  subjectOfNote,
  toMarkdown,
  type NoteFilter,
} from '../domain/notes'
import { sortedSubjects } from '../domain/trails'
import type { Note, NoteKind } from '../domain/types'

function NoteCard({ note, due, onOpen }: { note: Note; due: boolean; onOpen: () => void }) {
  const { data } = useStudy()
  const text = plainText(note.body || (note.quote ?? ''))
  const badge = due
    ? 'Revisar hoje'
    : note.kind === 'question' && (note.resolved ? 'Resolvida' : 'Em aberto')

  return (
    <button className="card note" style={themed(subjectOfNote(data, note)?.color)} onClick={onOpen}>
      <span className="tags">
        {NOTE_LABEL[note.kind]}
        {badge && <em>{badge}</em>}
        {note.pinned && (
          <>
            <Icon name="pin" />
            <span className="sr-only">Fixada</span>
          </>
        )}
      </span>
      {(note.title || !text) && <strong>{noteTitle(note)}</strong>}
      {text && <span className="note-text">{text}</span>}
      <small>{noteOrigin(data, note)}</small>
    </button>
  )
}

export function NotesPage() {
  usePageTitle('Notas')
  const { data } = useStudy()
  const navigate = useNavigate()
  const [filter, setFilter] = useState<NoteFilter>({ search: '', kind: '', subjectId: '' })
  const [opened, setOpened] = useState<string | 'new' | null>(null)
  const [copied, setCopied] = useState('')
  const today = toDay(new Date())
  const notes = filterNotes(data, filter)
  const due = new Set(dueNotes(data.notes, today).map(({ id }) => id))
  const openedNote = data.notes.find(({ id }) => id === opened)

  const change = (changes: Partial<NoteFilter>) => {
    setCopied('')
    setFilter({ ...filter, ...changes })
  }

  /** O resumo de um livro é longo demais para uma janela, então abre na página dele. */
  function open({ id, bookId }: Note) {
    if (bookId && bookSummary(data.notes, bookId)?.id === id)
      void navigate(`/biblioteca/${bookId}/resumo`)
    else setOpened(id)
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(toMarkdown(data, notes))
      setCopied(notes.length === 1 ? '1 nota copiada.' : `${notes.length} notas copiadas.`)
    } catch {
      setCopied('O navegador não deixou copiar.')
    }
  }

  const start: Partial<Note> = {
    subjectId: filter.subjectId || null,
    ...(filter.kind === 'summary' || filter.kind === 'question'
      ? changeKind({ kind: 'note', reviewStep: null, reviewDue: null } as Note, filter.kind, today)
      : {}),
  }

  return (
    <>
      <header className="page-header">
        <h1>Notas</h1>
        <button className="primary" onClick={() => setOpened('new')}>
          <Icon name="plus" />
          Nova nota
        </button>
      </header>
      {data.notes.length > 0 && (
        <>
          <div className="filters">
            <input
              type="search"
              aria-label="Buscar nas notas"
              placeholder="Buscar nas notas"
              value={filter.search}
              onChange={(event) => change({ search: event.target.value })}
            />
            <select
              aria-label="Tema"
              value={filter.subjectId}
              onChange={(event) => change({ subjectId: event.target.value })}
            >
              <option value="">Todos os temas</option>
              {sortedSubjects(data).map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.title}
                </option>
              ))}
            </select>
          </div>
          <div className="row note-tools">
            <div className="chips" role="group" aria-label="Tipo de nota">
              {[['', 'Todas'] as const, ...Object.entries(NOTE_LABEL)].map(([kind, label]) => (
                <button
                  key={kind}
                  aria-pressed={filter.kind === kind}
                  onClick={() => change({ kind: kind as NoteKind | '' })}
                >
                  {kind ? `${label}s` : label}
                </button>
              ))}
            </div>
            <button className="quiet" disabled={!notes.length} onClick={() => void copy()}>
              <Icon name="copy" />
              <span aria-live="polite">{copied || 'Copiar em Markdown'}</span>
            </button>
          </div>
        </>
      )}
      {groupBySubject(data, notes).map(({ subject, notes }) => (
        <section key={subject?.id ?? ''} className="note-group" style={themed(subject?.color)}>
          <h2>
            {subject?.title ?? 'Sem tema'}
            <small>{notes.length === 1 ? '1 nota' : `${notes.length} notas`}</small>
          </h2>
          <div className="notes">
            {notes.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                due={due.has(note.id)}
                onOpen={() => open(note)}
              />
            ))}
          </div>
        </section>
      ))}
      {!notes.length &&
        (data.notes.length ? (
          <EmptyState icon="search" title="Nenhuma nota encontrada">
            Tente outra palavra, outro tema ou outro tipo.
            <button onClick={() => change({ search: '', subjectId: '', kind: '' })}>
              Limpar filtro
            </button>
          </EmptyState>
        ) : (
          <EmptyState icon="notes" title="Nenhuma nota ainda">
            Escreva resumos, notas e dúvidas. Os resumos voltam para revisão no painel.
          </EmptyState>
        ))}
      {opened === 'new' && <NoteDialog start={start} onClose={() => setOpened(null)} />}
      {openedNote && <NoteDialog note={openedNote} onClose={() => setOpened(null)} />}
    </>
  )
}
