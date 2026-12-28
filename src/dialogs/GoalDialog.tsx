import { Dialog } from '../components/Dialog'
import { RecordForm } from '../components/RecordForm'
import { useStudy } from '../data/StudyContext'

export function GoalDialog({ onClose }: { onClose: () => void }) {
  const { data, saveSettings } = useStudy()
  return (
    <Dialog title="Meta semanal" onClose={onClose}>
      <RecordForm
        onSubmit={async ({ hours }) => {
          const saved = await saveSettings({ weeklyGoalMinutes: Math.round(Number(hours) * 60) })
          if (!saved) return 'Não foi salvo. Tente de novo.'
          onClose()
        }}
      >
        <label>
          Horas por semana
          <input
            name="hours"
            type="number"
            min={0.5}
            max={100}
            step={0.5}
            required
            defaultValue={data.settings.weeklyGoalMinutes / 60}
          />
        </label>
      </RecordForm>
    </Dialog>
  )
}
