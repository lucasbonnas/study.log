import { useStudy } from './StudyContext'

export type TimerTarget = { lessonId: string } | { bookId: string }

export function useTimer() {
  const { data, update, saveSettings } = useStudy()
  const { timerStartedAt, timerLessonId, timerBookId } = data.settings

  return {
    startedAt: timerStartedAt,
    lessonId: timerLessonId,
    bookId: timerBookId,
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
        timerLessonId: 'lessonId' in target ? target.lessonId : null,
        timerBookId: 'bookId' in target ? target.bookId : null,
      })
    },
    clear: () => saveSettings({ timerStartedAt: null, timerLessonId: null, timerBookId: null }),
  }
}
