import type { Settings } from './types'

type Timer = Pick<Settings, 'timerStartedAt' | 'timerPausedAt'>

/** A partir daqui, é provável que o cronômetro tenha ficado ligado sem querer. */
export const FORGOTTEN_AFTER = 3 * 60 * 60

/** Segundos estudados. Durante uma pausa, o tempo fica parado. */
export function elapsedSeconds({ timerStartedAt, timerPausedAt }: Timer, now: number): number {
  if (!timerStartedAt) return 0
  const end = timerPausedAt ? Date.parse(timerPausedAt) : now
  return Math.max(0, Math.floor((end - Date.parse(timerStartedAt)) / 1000))
}

/** Continua a contagem como se a pausa não tivesse existido. */
export function resumed({ timerStartedAt, timerPausedAt }: Timer, now: number): Timer {
  if (!timerStartedAt || !timerPausedAt) return { timerStartedAt, timerPausedAt: null }
  const start = Date.parse(timerStartedAt) + (now - Date.parse(timerPausedAt))
  return { timerStartedAt: new Date(start).toISOString(), timerPausedAt: null }
}
