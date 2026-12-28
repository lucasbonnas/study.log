import { Dialog } from '../components/Dialog'
import { RecordForm } from '../components/RecordForm'
import { useStudy } from '../data/StudyContext'
import { parseLessons } from '../domain/bulk'
import { lessonsOf, nextPosition, stagesOf } from '../domain/trails'

interface Props {
  subjectId: string
  /** A etapa sugerida: a que está em estudo. */
  stageId: string | undefined
  onClose: () => void
}

export function BulkDialog({ subjectId, stageId, onClose }: Props) {
  const { data, insert } = useStudy()

  return (
    <Dialog title="Adicionar várias aulas" onClose={onClose}>
      <RecordForm
        submitLabel="Adicionar"
        onSubmit={async (values) => {
          const lessons = parseLessons(values.lines!)
          if (!lessons.length) return 'Escreva pelo menos uma aula.'
          const stageId = values.stageId!
          const first = nextPosition(lessonsOf(data, stageId))
          const saved = await Promise.all(
            lessons.map(({ title, url }, index) =>
              insert('lessons', {
                id: crypto.randomUUID(),
                stageId,
                title: title.slice(0, 300),
                url,
                kind: url?.includes('youtu') ? 'video' : 'reading',
                minutes: 0,
                optional: false,
                status: 'todo',
                slidesUrl: null,
                source: '',
                topics: '',
                why: '',
                completedOn: null,
                lastStudiedAt: null,
                position: first + index,
              }),
            ),
          )
          const failed = saved.filter((ok) => !ok).length
          if (failed) return `${failed} de ${lessons.length} aulas não foram salvas.`
          onClose()
        }}
      >
        <label>
          Etapa
          <select name="stageId" defaultValue={stageId}>
            {stagesOf(data, subjectId).map(({ id, title }) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Uma aula por linha: título | link
          <textarea
            className="writing"
            name="lines"
            placeholder="Aula 1: Introdução | https://…"
            required
          />
        </label>
      </RecordForm>
    </Dialog>
  )
}
