import type { Template } from '../content/templates'
import { withInserted, withRemoved, withUpdated } from '../data/changes'
import type { StudyRepository } from '../data/repository'
import type { StudyData } from '../domain/types'
import { emptyData, makeLesson } from './fixtures'

export interface MemoryRepository extends StudyRepository {
  data: StudyData
}

export function memoryRepository(initial: StudyData = emptyData()): MemoryRepository {
  const repository: MemoryRepository = {
    data: structuredClone(initial),
    load: async () => structuredClone(repository.data),
    async importSubject(template: Template) {
      const { data } = repository
      const subjectId = `tema-${data.subjects.length + 1}`
      const { title, goal, color } = template
      data.subjects.push({ id: subjectId, title, goal, color, position: data.subjects.length + 1 })
      template.stages.forEach((stage, s) => {
        const stageId = `${subjectId}-${s}`
        data.stages.push({
          id: stageId,
          subjectId,
          title: stage.title,
          goal: stage.goal,
          position: s + 1,
        })
        stage.lessons.forEach((lesson, l) =>
          data.lessons.push(
            makeLesson({ ...lesson, id: `${stageId}-${l}`, stageId, position: l + 1 }),
          ),
        )
      })
    },
    async insert(collection, record) {
      repository.data = withInserted(repository.data, collection, record)
    },
    async update(collection, id, changes) {
      repository.data = withUpdated(repository.data, collection, id, changes)
    },
    async remove(collection, id) {
      repository.data = withRemoved(repository.data, collection, id)
    },
    async saveSettings(changes) {
      Object.assign(repository.data.settings, changes)
    },
  }
  return repository
}
