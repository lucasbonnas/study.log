import type { StudyRepository } from '../data/repository'
import type { Subject } from '../domain/types'

export function memoryRepository(initial: Subject[] = []): StudyRepository {
  let subjects = structuredClone(initial)
  return {
    loadSubjects: async () => structuredClone(subjects),
    async importSubject(template) {
      const id = `tema-${subjects.length + 1}`
      const stages = template.stages.map((stage, s) => ({
        ...stage,
        id: `${id}-${s}`,
        lessons: stage.lessons.map((lesson, l) => ({
          ...lesson,
          id: `${id}-${s}-${l}`,
          status: 'todo' as const,
        })),
      }))
      subjects = [...subjects, { ...template, id, stages }]
    },
    async setLessonStatus(lessonId, status) {
      for (const subject of subjects)
        for (const stage of subject.stages)
          for (const lesson of stage.lessons) if (lesson.id === lessonId) lesson.status = status
    },
  }
}
