import { addDays, type Day } from './dates'

/** Hoje sem estudo ainda não quebra a sequência: ela só quebra quando o dia termina. */
export function currentStreak(activeDays: Iterable<Day>, today: Day): number {
  const active = new Set(activeDays)
  let day = active.has(today) ? today : addDays(today, -1)
  let streak = 0
  while (active.has(day)) {
    streak++
    day = addDays(day, -1)
  }
  return streak
}
