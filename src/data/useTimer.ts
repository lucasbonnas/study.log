import { elapsedSeconds, resumed } from '../domain/timer'
import { useStudy } from './StudyContext'

export type TimerTarget = { lessonId: string } | { bookId: string }

export function useTimer() {
  const { data, update, saveSettings } = useStudy()
  const { settings } = data

  return {
    startedAt: settings.timerStartedAt,
    paused: Boolean(settings.timerPausedAt),
    lessonId: settings.timerLessonId,
    bookId: settings.timerBookId,
    elapsed: (now: number) => elapsedSeconds(settings, now),
    start(target: TimerTarget) {
      const now = new Date().toISOString()
      if ('lessonId' in target) {
        const lesson = data.lessons.find(({ id }) => id === target.lessonId)
        void update('lessons', target.lessonId, {
          lastStudiedAt: now,
          ...(lesson?.status === 'todo' ? { status: 'doing' as const } : {}),
        })
      }
      if ('bookId' in target) void update('books', target.bookId, { lastOpenedAt: now })
      return saveSettings({
        timerStartedAt: now,
        timerPausedAt: null,
        timerLessonId: 'lessonId' in target ? target.lessonId : null,
        timerBookId: 'bookId' in target ? target.bookId : null,
      })
    },
    pause: () => saveSettings({ timerPausedAt: new Date().toISOString() }),
    resume: () => saveSettings(resumed(settings, Date.now())),
    clear: () =>
      saveSettings({
        timerStartedAt: null,
        timerPausedAt: null,
        timerLessonId: null,
        timerBookId: null,
      }),
  }
}
