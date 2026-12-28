import type { Progress } from '../domain/progress'

export function ProgressBar({ progress, label }: { progress: Progress; label: string }) {
  return (
    <div
      className="progress"
      role="progressbar"
      aria-label={label}
      aria-valuenow={progress.percent}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <span style={{ width: `${progress.percent}%` }} />
    </div>
  )
}
