import { newestFirst, noteTitle, plainText } from './notes'
import { fold } from './text'
import { lessonsOfSubject, sortedSubjects } from './trails'
import type { Book, Lesson, Note, StudyData, Subject } from './types'

const MAX_PER_GROUP = 6
const AROUND = 40

export interface SearchResults {
  subjects: Subject[]
  lessons: Lesson[]
  books: Book[]
  notes: Note[]
}

const wordsOf = (search: string) => fold(search).split(/\s+/).filter(Boolean)

/** Todas as palavras precisam aparecer. Quem tem todas no título vem antes. */
function find<T>(records: T[], words: string[], title: (r: T) => string, rest: (r: T) => string) {
  const has = (text: string) => words.every((word) => text.includes(word))
  const byTitle: T[] = []
  const byText: T[] = []
  for (const record of records) {
    const name = fold(title(record))
    if (has(name)) byTitle.push(record)
    else if (has(`${name} ${fold(rest(record))}`)) byText.push(record)
  }
  return [...byTitle, ...byText].slice(0, MAX_PER_GROUP)
}

/** Procura em tudo de uma vez, sem diferenciar acentos nem maiúsculas. */
export function searchAll(data: StudyData, search: string): SearchResults | null {
  const words = wordsOf(search)
  if (words.join('').length < 2) return null
  const subjects = sortedSubjects(data)
  return {
    subjects: find(
      subjects,
      words,
      ({ title }) => title,
      ({ goal }) => goal,
    ),
    lessons: find(
      subjects.flatMap(({ id }) => lessonsOfSubject(data, id)),
      words,
      ({ title }) => title,
      ({ source, topics, why }) => `${source} ${topics} ${why}`,
    ),
    books: find(
      data.books,
      words,
      ({ title }) => title,
      ({ author }) => author,
    ),
    notes: find(newestFirst(data.notes), words, noteTitle, ({ body, quote }) => `${body} ${quote}`),
  }
}

/** O pedaço da nota em volta da palavra buscada. */
export function excerpt(note: Note, search: string): string {
  const text = plainText(`${note.quote ?? ''}\n${note.body}`).normalize('NFC')
  const folded = fold(text)
  const found = wordsOf(search)
    .map((word) => folded.indexOf(word))
    .filter((index) => index >= 0)
  const start = Math.max(0, Math.min(...found, text.length) - AROUND)
  if (!found.length || !start) return text.slice(0, 3 * AROUND)
  return `…${text.slice(start, start + 3 * AROUND).replace(/^\S*\s/, '')}`
}
