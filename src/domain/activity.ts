import { bookOfLesson } from './books'
import { addDays, type Day } from './dates'
import { studiedMinutes } from './trails'
import type { Lesson, StudyData } from './types'

/** Acima disso é um curso de vários dias, que não cabe no dia em que terminou. */
const LONGEST_ESTIMATE = 4 * 60

export interface DayActivity {
  day: Day
  minutes: number
  completed: number
}

/**
 * Tempo de uma aula concluída sem cronômetro: a duração dela. Com tempo registrado na aula, vale
 * o registro. O que foi cronometrado no livro no mesmo dia já conta, então é descontado.
 */
function estimatedMinutes(data: StudyData, lesson: Lesson): number {
  if (lesson.minutes > LONGEST_ESTIMATE || studiedMinutes(data, lesson.id)) return 0
  const book = bookOfLesson(data.books, lesson)
  const reading = data.sessions
    .filter(({ bookId, studiedOn }) => book?.id === bookId && studiedOn === lesson.completedOn)
    .reduce((sum, { minutes }) => sum + minutes, 0)
  return Math.max(0, lesson.minutes - reading)
}

export interface StudyEntry {
  id: string
  day: Day
  title: string
  minutes: number
  lessonId: string | null
  /** Vazio quando o tempo vem de uma aula concluída sem cronômetro. */
  sessionId: string | null
}

/** Tudo o que conta como tempo de estudo. */
function studyEntries(data: StudyData): StudyEntry[] {
  const titleOf = (records: { id: string; title: string }[], id: string | null) =>
    records.find((record) => record.id === id)?.title
  const sessions = data.sessions.map(({ id, studiedOn, minutes, lessonId, bookId }) => ({
    id,
    day: studiedOn,
    title: titleOf(data.lessons, lessonId) ?? titleOf(data.books, bookId) ?? 'Estudo livre',
    minutes,
    lessonId,
    sessionId: id,
  }))
  const completed = data.lessons.flatMap((lesson) => {
    const minutes = lesson.completedOn ? estimatedMinutes(data, lesson) : 0
    const { id, title, completedOn } = lesson
    return minutes ? [{ id, day: completedOn!, title, minutes, lessonId: id, sessionId: null }] : []
  })
  return [...sessions, ...completed]
}

export interface HistoryDay {
  day: Day
  minutes: number
  entries: StudyEntry[]
}

/** O tempo de estudo dia a dia, do mais recente para o mais antigo. */
export const historyByDay = (data: StudyData): HistoryDay[] =>
  [...Map.groupBy(studyEntries(data), ({ day }) => day)]
    .map(([day, entries]) => ({
      day,
      entries,
      minutes: entries.reduce((sum, { minutes }) => sum + minutes, 0),
    }))
    .toSorted((a, b) => b.day.localeCompare(a.day))

export function activityByDay(data: StudyData): Map<Day, DayActivity> {
  const days = new Map<Day, DayActivity>()
  const at = (day: Day) => {
    const entry = days.get(day) ?? { day, minutes: 0, completed: 0 }
    days.set(day, entry)
    return entry
  }
  for (const { day, minutes } of studyEntries(data)) at(day).minutes += minutes
  for (const { completedOn } of data.lessons) if (completedOn) at(completedOn).completed++
  return days
}

/** Quantos dias se passaram desde segunda-feira. */
export function weekdayIndex(day: Day): number {
  const [year, month, date] = day.split('-').map(Number) as [number, number, number]
  return (new Date(year, month - 1, date).getDay() + 6) % 7
}

/** Semanas completas, de segunda a domingo, terminando na semana de `today`. */
export function lastWeeks(activity: Map<Day, DayActivity>, today: Day, weeks: number) {
  const start = addDays(today, -weekdayIndex(today) - (weeks - 1) * 7)
  return Array.from({ length: weeks * 7 }, (_, index) => {
    const day = addDays(start, index)
    return activity.get(day) ?? { day, minutes: 0, completed: 0 }
  })
}

export const totalMinutes = (days: DayActivity[]) => days.reduce((sum, d) => sum + d.minutes, 0)

export function intensity({ minutes, completed }: DayActivity): 0 | 1 | 2 | 3 | 4 {
  if (minutes >= 120) return 4
  if (minutes >= 60) return 3
  if (minutes >= 25) return 2
  return minutes || completed ? 1 : 0
}

/** Minutos por dia, de hoje até domingo, para cumprir a meta. Arredonda de 5 em 5. */
export const dailyPace = (remaining: number, today: Day): number =>
  Math.ceil(remaining / (7 - weekdayIndex(today)) / 5) * 5
