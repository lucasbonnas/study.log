/** Dia local no formato AAAA-MM-DD. Não usa toISOString, que converte para UTC. */
export type Day = string

export function toDay(date: Date): Day {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function addDays(day: Day, amount: number): Day {
  const [year, month, date] = day.split('-').map(Number) as [number, number, number]
  return toDay(new Date(year, month - 1, date + amount))
}

export function formatMinutes(total: number): string {
  const minutes = Math.round(total)
  if (minutes < 60) return `${minutes} min`
  const rest = minutes % 60
  return `${Math.floor(minutes / 60)}h${rest ? String(rest).padStart(2, '0') : ''}`
}

const LONG_FORECAST = 60

/** O dia em que `minutes` de estudo terminam com a meta da semana. */
export const finishDay = (minutes: number, weeklyGoal: number, today: Day): Day =>
  addDays(today, Math.ceil((minutes / weeklyGoal) * 7))

/** "12 de março", ou só "março de 2027" quando está longe demais para acertar o dia. */
export function formatForecast(day: Day, today: Day): string {
  const [year, month, date] = day.split('-').map(Number) as [number, number, number]
  const far = day > addDays(today, LONG_FORECAST)
  return new Date(year, month - 1, date).toLocaleDateString('pt-BR', {
    month: 'long',
    ...(far ? { year: 'numeric' } : { day: 'numeric' }),
  })
}

export const formatDay = (day: Day) => day.split('-').reverse().slice(0, 2).join('/')
