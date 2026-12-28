import { describe, expect, it } from 'vitest'
import { addDays, formatMinutes, toDay } from './dates'
import { nextLesson, stageProgress, subjectProgress } from './progress'
import { answerReview, isDue, startReview } from './review'
import { currentStreak } from './streak'
import type { Lesson, Stage, Subject } from './types'

const lesson = (id: string, extra: Partial<Lesson> = {}): Lesson => ({
  id,
  title: id,
  kind: 'video',
  status: 'todo',
  optional: false,
  minutes: 0,
  ...extra,
})
const stage = (id: string, lessons: Lesson[]): Stage => ({ id, title: id, goal: '', lessons })
const subject = (stages: Stage[]): Subject => ({
  id: 's',
  title: 's',
  goal: '',
  color: '#000000',
  stages,
})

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

describe('progresso', () => {
  it('ignora opcionais', () => {
    const a = stage('a', [lesson('1', { status: 'done' }), lesson('2', { optional: true })])
    expect(stageProgress(a)).toEqual({ done: 1, total: 1, percent: 100 })
  })
  it('conta os opcionais quando a etapa só tem opcionais, sem afetar o tema', () => {
    const required = stage('a', [lesson('1', { status: 'done' })])
    const extra = stage('b', [lesson('2', { optional: true })])
    expect(stageProgress(extra).total).toBe(1)
    expect(subjectProgress(subject([required, extra]))).toEqual({ done: 1, total: 1, percent: 100 })
  })
  it('não divide por zero em tema vazio', () => {
    expect(subjectProgress(subject([])).percent).toBe(0)
  })
  it('prioriza a aula em andamento', () => {
    const s = subject([stage('a', [lesson('1'), lesson('2', { status: 'doing' })])])
    expect(nextLesson(s)?.id).toBe('2')
  })
  it('não sugere opcionais nem concluídas', () => {
    const s = subject([
      stage('a', [lesson('1', { status: 'done' }), lesson('2', { optional: true })]),
    ])
    expect(nextLesson(s)).toBeUndefined()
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
