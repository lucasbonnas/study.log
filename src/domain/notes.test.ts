import { expect, it } from 'vitest'
import { withRemoved } from '../data/changes'
import { emptyData, makeLesson, makeNote } from '../test/fixtures'
import {
  changeKind,
  dueNotes,
  filterNotes,
  groupBySubject,
  noteTitle,
  plainText,
  toMarkdown,
} from './notes'

const today = '2026-12-27'

it('tira a marcação do Markdown e usa a primeira linha como título', () => {
  expect(plainText('## Oi\n- **a** `b` [link](https://x.y)')).toBe('Oi a b link')
  expect(noteTitle(makeNote({ body: '\n# Atenção\ntexto' }))).toBe('Atenção')
  expect(noteTitle(makeNote({ quote: 'trecho do livro' }))).toBe('trecho do livro')
  expect(plainText('| a | b |\n|---|:-:|\n| c | d |')).toBe('a b c d')
  expect(noteTitle(makeNote({ body: 'a'.repeat(99) }))).toHaveLength(80)
  expect(noteTitle(makeNote())).toBe('Sem título')
})

it('busca sem acentos, em qualquer ordem, e põe as fixadas na frente', () => {
  const data = {
    ...emptyData(),
    lessons: [makeLesson({ title: 'Transformers' })],
    notes: [
      makeNote({ id: '1', body: 'Atenção múltipla', updatedAt: '2026-12-03' }),
      makeNote({ id: '2', body: 'multipla atencao', pinned: true, updatedAt: '2026-12-01' }),
      makeNote({ id: '3', kind: 'question', lessonId: 'l' }),
    ],
  }
  const find = (changes: object) =>
    filterNotes(data, { search: '', kind: '', subjectId: '', ...changes }).map(({ id }) => id)
  expect(find({ search: 'MÚLTIPLA atenção' })).toEqual(['2', '1'])
  expect(find({ search: 'transformers' })).toEqual(['3'])
  expect(find({ kind: 'question' })).toEqual(['3'])
})

it('agrupa por tema, na ordem dos temas, e deixa as sem tema por último', () => {
  const subject = { title: '', goal: '', color: '#000000' }
  const data = {
    ...emptyData(),
    subjects: [
      { ...subject, id: 'b', position: 2 },
      { ...subject, id: 'a', position: 1 },
      { ...subject, id: 'vazio', position: 3 },
    ],
  }
  const notes = [
    makeNote({ id: '1' }),
    makeNote({ id: '2', subjectId: 'b' }),
    makeNote({ id: '3', subjectId: 'a' }),
    makeNote({ id: '4', subjectId: 'b' }),
    makeNote({ id: '5', subjectId: 'apagado' }),
  ]
  expect(
    groupBySubject(data, notes).map((group) => [group.subject?.id, group.notes.map((n) => n.id)]),
  ).toEqual([
    ['a', ['3']],
    ['b', ['2', '4']],
    [undefined, ['1', '5']],
  ])
})

it('só resumos entram na revisão sozinhos', () => {
  const start = { reviewStep: 0, reviewDue: '2026-12-28' }
  expect(changeKind(makeNote(), 'summary', today)).toMatchObject(start)
  expect(changeKind(makeNote({ kind: 'summary', ...start }), 'note', today)).toMatchObject({
    reviewStep: null,
    reviewDue: null,
  })
  // Uma revisão ligada à mão continua ao trocar entre nota e dúvida.
  expect(changeKind(makeNote(start), 'question', today)).not.toHaveProperty('reviewDue')
  const due = makeNote({ id: 'x', reviewStep: 2, reviewDue: today })
  expect(dueNotes([makeNote(start), makeNote(), due], today)).toEqual([due])
})

it('apagar uma aula ou um tema mantém a nota, sem o vínculo', () => {
  const data = {
    ...emptyData(),
    subjects: [{ id: 's', title: '', goal: '', color: '', position: 1 }],
    stages: [{ id: 'a', subjectId: 's', title: '', goal: '', position: 1 }],
    lessons: [makeLesson()],
    notes: [makeNote({ subjectId: 's', lessonId: 'l' })],
  }
  expect(withRemoved(data, 'lessons', 'l').notes[0]).toMatchObject({
    subjectId: 's',
    lessonId: null,
  })
  expect(withRemoved(data, 'subjects', 's').notes[0]).toMatchObject({
    subjectId: null,
    lessonId: null,
  })
})

it('exporta em Markdown', () => {
  const notes = [makeNote({ title: 'T', body: 'corpo', quote: 'a\nb', kind: 'highlight' })]
  expect(toMarkdown(emptyData(), notes)).toBe('# T\n\nDestaque, Nota livre\n\n> a\n> b\n\ncorpo')
})
