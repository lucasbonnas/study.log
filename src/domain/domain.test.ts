import { describe, expect, it } from 'vitest'
import { activityByDay, intensity, lastWeeks, totalMinutes, weekdayIndex } from './activity'
import { parseLessons } from './bulk'
import { addDays, formatMinutes, toDay } from './dates'
import { greeting } from './greeting'
import { answerReview, isDue, startReview } from './review'
import { currentStreak } from './streak'
import { currentLesson, lessonsOfSubject, progressOf, queueOf } from './trails'
import type { Lesson, StudyData } from './types'
import { emptyData, makeLesson } from '../test/fixtures'

function dataWith(lessons: Partial<Lesson>[]): StudyData {
  return {
    ...emptyData(),
    subjects: [{ id: 's', title: 'Tema', goal: '', color: '#0b6467', position: 1 }],
    stages: [
      { id: 'b', subjectId: 's', title: 'Segunda', goal: '', position: 2 },
      { id: 'a', subjectId: 's', title: 'Primeira', goal: '', position: 1 },
    ],
    lessons: lessons.map((lesson, index) =>
      makeLesson({ id: String(index), stageId: 'a', position: index, ...lesson }),
    ),
  }
}

describe('datas', () => {
  it('usa o dia local, mesmo perto da meia-noite', () => {
    expect(toDay(new Date(2026, 11, 27, 23, 59))).toBe('2026-12-27')
  })
  it('atravessa mês, ano e fevereiro bissexto', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29')
  })
  it('formata durações', () => {
    expect([45, 60, 104].map(formatMinutes)).toEqual(['45 min', '1h', '1h44'])
  })
})

describe('trilhas', () => {
  it('ignora opcionais no progresso, a não ser que só existam opcionais', () => {
    const done = makeLesson({ status: 'done' })
    const optional = makeLesson({ optional: true })
    expect(progressOf([done, optional])).toEqual({ done: 1, total: 1, percent: 100 })
    expect(progressOf([optional]).total).toBe(1)
    expect(progressOf([]).percent).toBe(0)
  })
  it('segue a ordem das etapas, não a de chegada', () => {
    const data = dataWith([{ id: 'x', stageId: 'b' }, { id: 'y' }])
    expect(lessonsOfSubject(data, 's').map((l) => l.id)).toEqual(['y', 'x'])
  })
  it('deixa fora da fila as concluídas e as opcionais não começadas', () => {
    const data = dataWith([
      { id: 'feita', status: 'done' },
      { id: 'opcional', optional: true },
      { id: 'opcional-aberta', optional: true, status: 'doing' },
      { id: 'pendente' },
    ])
    expect(queueOf(data, 's').map((l) => l.id)).toEqual(['opcional-aberta', 'pendente'])
  })
  it('retoma a aula estudada por último', () => {
    const data = dataWith([
      { id: 'nova' },
      { id: 'antiga', status: 'doing', lastStudiedAt: '2026-12-01T10:00:00Z' },
      { id: 'recente', status: 'doing', lastStudiedAt: '2026-12-20T10:00:00Z' },
    ])
    expect(currentLesson(data)?.id).toBe('recente')
    expect(currentLesson(dataWith([{ status: 'done' }]))).toBeUndefined()
  })
})

describe('atividade', () => {
  const sunday = '2026-12-27'
  it('começa a semana na segunda', () => {
    expect([weekdayIndex(sunday), weekdayIndex('2026-12-21')]).toEqual([6, 0])
    const days = lastWeeks(new Map(), sunday, 2)
    expect([days.length, days[0]!.day, days.at(-1)!.day]).toEqual([14, '2026-12-14', sunday])
  })
  it('soma sessões do mesmo dia e conta aulas concluídas', () => {
    const data = dataWith([{ status: 'done', completedOn: sunday }])
    data.sessions = [20, 45].map((minutes, i) => ({
      id: String(i),
      lessonId: null,
      bookId: null,
      studiedOn: sunday,
      minutes,
    }))
    const week = lastWeeks(activityByDay(data), sunday, 1)
    expect(week.at(-1)).toEqual({ day: sunday, minutes: 65, completed: 1 })
    expect(totalMinutes(week)).toBe(65)
  })
  it('gradua a intensidade', () => {
    const level = (minutes: number, completed = 0) => intensity({ day: '', minutes, completed })
    expect([level(0), level(0, 1), level(25), level(60), level(120)]).toEqual([0, 1, 2, 3, 4])
  })
})

describe('entrada de texto', () => {
  it('lê aulas em lote com ou sem link', () => {
    expect(parseLessons(' Aula 1 | https://a.b/c \n\nLer capítulo 2\nhttps://x.y')).toEqual([
      { title: 'Aula 1', url: 'https://a.b/c' },
      { title: 'Ler capítulo 2', url: null },
      { title: 'https://x.y', url: 'https://x.y' },
    ])
  })
  it('cumprimenta conforme a hora', () => {
    expect([4, 8, 14, 21].map((hour) => greeting('Lucas Bonnas', hour))).toEqual([
      'Boa noite, Lucas',
      'Bom dia, Lucas',
      'Boa tarde, Lucas',
      'Boa noite, Lucas',
    ])
    expect(greeting('  ', 8)).toBe('Bom dia')
  })
})

describe('revisão espaçada', () => {
  const today = '2026-12-27'
  it('avança pelos intervalos e para no último', () => {
    let state = startReview(today)
    const dues = [state.due]
    for (let i = 0; i < 6; i++) dues.push((state = answerReview(state, true, today)).due)
    expect(dues).toEqual([1, 3, 7, 14, 30, 60, 60].map((n) => addDays(today, n)))
  })
  it('recomeça quando a pessoa esquece', () => {
    expect(answerReview({ step: 4, due: today }, false, today)).toEqual(startReview(today))
  })
  it('inclui notas atrasadas', () => {
    expect(isDue({ step: 0, due: '2026-12-01' }, today)).toBe(true)
    expect(isDue({ step: 0, due: '2026-12-28' }, today)).toBe(false)
  })
})

describe('sequência', () => {
  const today = '2026-12-27'
  it('mantém a sequência de ontem enquanto o dia não termina', () => {
    expect(currentStreak(['2026-12-26', '2026-12-25'], today)).toBe(2)
  })
  it('quebra com um dia de intervalo', () => {
    expect(currentStreak(['2026-12-27', '2026-12-25'], today)).toBe(1)
    expect(currentStreak([], today)).toBe(0)
  })
})
