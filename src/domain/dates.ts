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

export const formatDay = (day: Day) => day.split('-').reverse().slice(0, 2).join('/')
