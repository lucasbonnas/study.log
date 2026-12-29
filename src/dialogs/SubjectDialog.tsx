import { useNavigate } from 'react-router'
import { Dialog } from '../components/Dialog'
import { RecordForm } from '../components/RecordForm'
import { useStudy } from '../data/StudyContext'
import { nextPosition } from '../domain/trails'
import type { Subject } from '../domain/types'

const COLORS: Record<string, string> = {
  '#0b6467': 'Petróleo',
  '#4b4a9c': 'Índigo',
  '#a8452a': 'Terracota',
  '#7d3a63': 'Ameixa',
  '#5a661d': 'Oliva',
  '#3b4048': 'Grafite',
}

export function SubjectDialog({ subject, onClose }: { subject?: Subject; onClose: () => void }) {
  const { data, insert, update, remove } = useStudy()
  const navigate = useNavigate()
  const unused = Object.keys(COLORS).find((c) => !data.subjects.some((s) => s.color === c))
  const color = subject?.color ?? unused ?? '#0b6467'

  return (
    <Dialog title={subject ? 'Editar trilha' : 'Nova trilha'} onClose={onClose}>
      <RecordForm
        onSubmit={async (values) => {
          const fields = { title: values.title!, goal: values.goal!, color: values.color! }
          if (subject) {
            if (!(await update('subjects', subject.id, fields))) return 'Não foi salvo.'
          } else {
            const id = crypto.randomUUID()
            const position = nextPosition(data.subjects)
            if (!(await insert('subjects', { id, position, ...fields }))) return 'Não foi salvo.'
            void navigate(`/trilhas/${id}`)
          }
          onClose()
        }}
        onDelete={
          subject &&
          (() => {
            void remove('subjects', subject.id)
            void navigate('/trilhas')
            onClose()
          })
        }
      >
        <label>
          Nome
          <input name="title" required maxLength={200} defaultValue={subject?.title} />
        </label>
        <label>
          Objetivo
          <textarea name="goal" defaultValue={subject?.goal} />
        </label>
        <fieldset className="colors">
          <legend>Cor</legend>
          {Object.entries(COLORS).map(([value, name]) => (
            <input
              key={value}
              type="radio"
              name="color"
              value={value}
              aria-label={name}
              defaultChecked={value === color}
              style={{ background: value }}
            />
          ))}
        </fieldset>
        {subject && <p className="muted">Excluir a trilha também exclui as etapas e aulas dela.</p>}
      </RecordForm>
    </Dialog>
  )
}
