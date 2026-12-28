import type { LessonKind } from '../domain/types'
import aiEngineering from './ai-engineering.json'

export interface TemplateLesson {
  title: string
  kind: LessonKind
  minutes: number
  optional: boolean
  url?: string
  slidesUrl?: string
  source?: string
  topics?: string
  why?: string
}

export interface Template {
  title: string
  goal: string
  color: string
  stages: { title: string; goal: string; lessons: TemplateLesson[] }[]
}

export const templates = [aiEngineering as Template]
