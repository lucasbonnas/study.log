import { expect, it } from 'vitest'
import { templates } from './templates'

const lessons = templates.flatMap((t) => t.stages.flatMap((s) => s.lessons))

it('só usa links https', () => {
  for (const lesson of lessons)
    for (const url of [lesson.url, lesson.slidesUrl])
      if (url) expect(new URL(url).protocol).toBe('https:')
})

it('não repete ids nem deixa títulos vazios', () => {
  expect(new Set(lessons.map((l) => l.id)).size).toBe(lessons.length)
  expect(lessons.every((l) => l.title.trim())).toBe(true)
})

it('explica por que cada aula está na trilha', () => {
  expect(lessons.filter((l) => !l.why).map((l) => l.title)).toEqual([])
})
