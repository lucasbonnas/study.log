import { addDays, type Day } from './dates'
import type { StudyData } from './types'

export interface DayActivity {
  day: Day
  minutes: number
  completed: number
}

export function activityByDay(data: StudyData): Map<Day, DayActivity> {
  const days = new Map<Day, DayActivity>()
  const at = (day: Day) => {
    const entry = days.get(day) ?? { day, minutes: 0, completed: 0 }
    days.set(day, entry)
    return entry
  }
  for (const session of data.sessions) at(session.studiedOn).minutes += session.minutes
  for (const lesson of data.lessons) if (lesson.completedOn) at(lesson.completedOn).completed++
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
