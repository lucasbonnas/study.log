import type { Day } from './dates'
import { fold } from './text'
import { isDue, startReview } from './review'
import { sortedSubjects } from './trails'
import type { Note, NoteKind, StudyData, Subject } from './types'

export const NOTE_LABEL: Record<NoteKind, string> = {
  summary: 'Resumo',
  note: 'Nota',
  question: 'Dúvida',
  highlight: 'Destaque',
}

/** Texto corrido, sem a marcação do Markdown. */
export const plainText = (markdown: string) =>
  markdown
    .replace(/^```.*$/gm, '')
    .replace(/^[\s|:-]+$/gm, '')
    .replace(/\|/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s*(#{1,6}|>|[-*+]|\d+\.)\s+/gm, '')
    .replace(/(\*\*|__|~~|`)/g, '')
    .replace(/\s+/g, ' ')
    .trim()

export function noteTitle({ title, body, quote }: Note): string {
  if (title) return title
  const firstLine = body.split('\n').map(plainText).find(Boolean)
  const text = firstLine ?? plainText(quote ?? '')
  return (text.length > 80 ? `${text.slice(0, 79).trimEnd()}…` : text) || 'Sem título'
}

export const subjectOfNote = (data: StudyData, note: Note): Subject | undefined =>
  data.subjects.find(({ id }) => id === note.subjectId)

export const noteOrigin = (data: StudyData, note: Note): string =>
  data.lessons.find(({ id }) => id === note.lessonId)?.title ??
  data.books.find(({ id }) => id === note.bookId)?.title ??
  subjectOfNote(data, note)?.title ??
  'Nota livre'

export const newestFirst = (notes: Note[]) =>
  notes.toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt))

/** O resumo do livro inteiro: ligado ao livro, mas a nenhuma página. */
export const bookSummary = (notes: Note[], bookId: string): Note | undefined =>
  newestFirst(notes).find(
    (note) => note.kind === 'summary' && note.bookId === bookId && note.page === null,
  )

export const openQuestions = (notes: Note[]) =>
  newestFirst(notes.filter((note) => note.kind === 'question' && !note.resolved))

export const reviewOf = ({ reviewStep, reviewDue }: Note) =>
  reviewStep === null || reviewDue === null ? null : { step: reviewStep, due: reviewDue }

export function dueNotes(notes: Note[], today: Day): Note[] {
  return notes
    .filter((note) => {
      const review = reviewOf(note)
      return review && isDue(review, today)
    })
    .toSorted((a, b) => a.reviewDue!.localeCompare(b.reviewDue!) || a.id.localeCompare(b.id))
}

export const reviewStart = (today: Day) => {
  const { step, due } = startReview(today)
  return { reviewStep: step, reviewDue: due }
}

export const NO_REVIEW = { reviewStep: null, reviewDue: null }

/** Resumos entram na revisão sozinhos; nos outros tipos a pessoa escolhe. */
export function changeKind(note: Note, kind: NoteKind, today: Day): Partial<Note> {
  if (kind === note.kind) return {}
  const changes = { kind, resolved: false }
  if (kind === 'summary') return reviewOf(note) ? changes : { ...changes, ...reviewStart(today) }
  return note.kind === 'summary' ? { ...changes, ...NO_REVIEW } : changes
}

export interface NoteFilter {
  search: string
  kind: NoteKind | ''
  subjectId: string
}

/** Fixadas primeiro, depois as mais recentes. A busca ignora acentos. */
export function filterNotes(data: StudyData, { search, kind, subjectId }: NoteFilter): Note[] {
  const words = fold(search).split(/\s+/).filter(Boolean)
  const found = data.notes.filter((note) => {
    if (kind && note.kind !== kind) return false
    if (subjectId && note.subjectId !== subjectId) return false
    const text = fold([note.title, note.body, note.quote ?? '', noteOrigin(data, note)].join(' '))
    return words.every((word) => text.includes(word))
  })
  return newestFirst(found).toSorted((a, b) => Number(b.pinned) - Number(a.pinned))
}

export interface NoteGroup {
  subject: Subject | null
  notes: Note[]
}

/** Um grupo por tema, na ordem dos temas. As notas sem tema ficam por último. */
export const groupBySubject = (data: StudyData, notes: Note[]): NoteGroup[] =>
  [...sortedSubjects(data), null]
    .map((subject) => ({
      subject,
      notes: notes.filter((note) => (subjectOfNote(data, note) ?? null) === subject),
    }))
    .filter((group) => group.notes.length > 0)

export const toMarkdown = (data: StudyData, notes: Note[]): string =>
  notes
    .map((note) =>
      [
        `# ${noteTitle(note)}`,
        `${NOTE_LABEL[note.kind]}, ${noteOrigin(data, note)}${note.page ? `, p. ${note.page}` : ''}`,
        note.quote?.replace(/^/gm, '> '),
        note.body,
      ]
        .filter(Boolean)
        .join('\n\n'),
    )
    .join('\n\n---\n\n')
