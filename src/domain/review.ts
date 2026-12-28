import { addDays, type Day } from './dates'

export const REVIEW_INTERVALS = [1, 3, 7, 14, 30, 60] as const

export interface ReviewState {
  step: number
  due: Day
}

export const startReview = (today: Day): ReviewState => ({ step: 0, due: addDays(today, 1) })

/** Lembrou: avança um intervalo. Esqueceu: volta para o começo. */
export function answerReview(state: ReviewState, remembered: boolean, today: Day): ReviewState {
  if (!remembered) return startReview(today)
  const step = Math.min(REVIEW_INTERVALS.length - 1, state.step + 1)
  return { step, due: addDays(today, REVIEW_INTERVALS[step]!) }
}

export const isDue = (state: ReviewState, today: Day) => state.due <= today
