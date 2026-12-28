import type { Lesson, Subject } from '../domain/types'
import aiEngineering from './ai-engineering.json'

type TemplateLesson = Omit<Lesson, 'id' | 'status'>
interface Template {
  title: string
  goal: string
  color: string
  stages: { title: string; goal: string; lessons: TemplateLesson[] }[]
}

/** Transforma um modelo de trilha em um tema novo, com tudo por fazer. */
export function fromTemplate(id: string, template: Template): Subject {
  return {
    ...template,
    id,
    stages: template.stages.map((stage, s) => ({
      ...stage,
      id: `${id}-${s + 1}`,
      lessons: stage.lessons.map((lesson, l) => ({
        ...lesson,
        id: `${id}-${s + 1}-${l + 1}`,
        status: 'todo',
      })),
    })),
  }
}

export const templates: Subject[] = [fromTemplate('ai-engineering', aiEngineering as Template)]
