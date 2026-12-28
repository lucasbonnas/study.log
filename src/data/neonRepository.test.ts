import { expect, it } from 'vitest'
import { emptyData, makeLesson } from '../test/fixtures'
import { fromRow, toRow } from './casing'
import { withRemoved } from './changes'

it('converte nomes entre o banco e o app, ida e volta', () => {
  const lesson = makeLesson({ slidesUrl: 'https://a.b', completedOn: '2026-12-27' })
  expect(toRow(lesson)).toMatchObject({ slides_url: 'https://a.b', completed_on: '2026-12-27' })
  expect(fromRow(toRow(lesson))).toEqual(lesson)
})

it('apaga em cascata na tela como o banco faz', () => {
  const data = {
    ...emptyData(),
    subjects: [{ id: 's', title: '', goal: '', color: '', position: 1 }],
    stages: [{ id: 'a', subjectId: 's', title: '', goal: '', position: 1 }],
    lessons: [makeLesson()],
  }
  expect(withRemoved(data, 'subjects', 's')).toMatchObject({ stages: [], lessons: [] })
})
