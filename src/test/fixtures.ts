import type { Lesson, StudyData } from '../domain/types'

export const emptyData = (): StudyData => ({
  subjects: [],
  stages: [],
  lessons: [],
  sessions: [],
  settings: {
    weeklyGoalMinutes: 300,
    timerStartedAt: null,
    timerLessonId: null,
    timerBookId: null,
  },
})

export const makeLesson = (changes: Partial<Lesson> = {}): Lesson => ({
  id: 'l',
  stageId: 'a',
  title: 'Aula',
  kind: 'video',
  status: 'todo',
  optional: false,
  minutes: 0,
  url: null,
  slidesUrl: null,
  source: '',
  topics: '',
  why: '',
  position: 0,
  completedOn: null,
  lastStudiedAt: null,
  ...changes,
})
