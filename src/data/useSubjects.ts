import { useCallback, useEffect, useState } from 'react'
import type { Template } from '../content/templates'
import { toDay } from '../domain/dates'
import { withLessonStatus } from '../domain/progress'
import type { LessonStatus, Subject } from '../domain/types'
import type { StudyRepository } from './repository'

export interface SubjectsState {
  subjects: Subject[] | null
  error: string | null
  reload: () => Promise<void>
  importSubject: (template: Template) => Promise<void>
  setStatus: (lessonId: string, status: LessonStatus) => Promise<void>
}

export function useSubjects(repository: StudyRepository): SubjectsState {
  const [subjects, setSubjects] = useState<Subject[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    try {
      const loaded = await repository.loadSubjects()
      setSubjects(loaded)
      setError(null)
    } catch {
      setError('Não consegui carregar seus estudos. Confira a conexão e tente de novo.')
    }
  }, [repository])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- o estado só muda depois da resposta
    void reload()
  }, [reload])

  const importSubject = async (template: Template) => {
    try {
      await repository.importSubject(template)
      await reload()
    } catch {
      setError('Não consegui criar a trilha. Nada foi salvo; tente de novo.')
    }
  }

  /** Muda na hora e desfaz se o banco recusar. */
  const setStatus = async (lessonId: string, status: LessonStatus) => {
    const previous = subjects
      ?.flatMap((s) => s.stages.flatMap((stage) => stage.lessons))
      .find((lesson) => lesson.id === lessonId)?.status
    if (!previous || previous === status) return
    setSubjects((current) => current && withLessonStatus(current, lessonId, status))
    try {
      await repository.setLessonStatus(lessonId, status, toDay(new Date()))
      setError(null)
    } catch {
      setSubjects((current) => current && withLessonStatus(current, lessonId, previous))
      setError('Não consegui salvar a mudança. Tente de novo.')
    }
  }

  return { subjects, error, reload, importSubject, setStatus }
}
