import type { Template } from '../content/templates'
import type { Day } from '../domain/dates'
import type { LessonStatus, Subject } from '../domain/types'

/** O que as telas precisam do banco. Os testes usam uma versão em memória. */
export interface StudyRepository {
  loadSubjects(): Promise<Subject[]>
  importSubject(template: Template): Promise<void>
  setLessonStatus(lessonId: string, status: LessonStatus, today: Day): Promise<void>
}
