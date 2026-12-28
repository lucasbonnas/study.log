import type { Lesson } from '../domain/types'
import aiEngineering from './ai-engineering.json'

export interface Template {
  title: string
  goal: string
  color: string
  stages: { title: string; goal: string; lessons: Omit<Lesson, 'id' | 'status'>[] }[]
}

export const templates = [aiEngineering as Template]
