import { Dialog } from '../components/Dialog'
import { MoveButtons } from '../components/MoveButtons'
import { RecordForm } from '../components/RecordForm'
import { useStudy } from '../data/StudyContext'
import { nextPosition, sortedSubjects, stagesOf } from '../domain/trails'
import type { Stage } from '../domain/types'

interface Props {
  stage?: Stage
  subjectId: string
  onClose: () => void
}

export function StageDialog({ stage, subjectId, onClose }: Props) {
  const { data, insert, update, remove } = useStudy()

  return (
    <Dialog title={stage ? 'Editar etapa' : 'Nova etapa'} onClose={onClose}>
      <RecordForm
        onSubmit={async (values) => {
          const target = values.subjectId ?? subjectId
          const fields = { title: values.title!, goal: values.goal!, subjectId: target }
          const position = nextPosition(stagesOf(data, target))
          const saved = stage
            ? await update('stages', stage.id, {
                ...fields,
                ...(target === stage.subjectId ? {} : { position }),
              })
            : await insert('stages', { id: crypto.randomUUID(), position, ...fields })
          if (!saved) return 'Não foi salvo. Tente de novo.'
          onClose()
        }}
        onDelete={
          stage &&
          (() => {
            void remove('stages', stage.id)
            onClose()
          })
        }
      >
        <label>
          Nome
          <input name="title" required maxLength={200} defaultValue={stage?.title} />
        </label>
        <label>
          O que você vai saber fazer
          <textarea name="goal" defaultValue={stage?.goal} />
        </label>
        {stage && (
          <>
            <label>
              Trilha
              <select name="subjectId" defaultValue={stage.subjectId}>
                {sortedSubjects(data).map(({ id, title }) => (
                  <option key={id} value={id}>
                    {title}
                  </option>
                ))}
              </select>
            </label>
            <MoveButtons
              collection="stages"
              id={stage.id}
              siblings={stagesOf(data, stage.subjectId)}
            />
            <p className="muted">Excluir a etapa também exclui as aulas dela.</p>
          </>
        )}
      </RecordForm>
    </Dialog>
  )
}
