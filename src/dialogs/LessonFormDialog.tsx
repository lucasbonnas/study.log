import { Dialog } from '../components/Dialog'
import { MoveButtons } from '../components/MoveButtons'
import { RecordForm } from '../components/RecordForm'
import { useStudy } from '../data/StudyContext'
import { KIND_LABEL } from '../domain/labels'
import { lessonsOf, nextPosition, sortedSubjects, stagesOf } from '../domain/trails'
import type { Lesson, LessonKind } from '../domain/types'

interface Props {
  lesson?: Lesson
  stageId: string
  onClose: () => void
  onDeleted?: () => void
}

export function LessonFormDialog({ lesson, stageId, onClose, onDeleted }: Props) {
  const { data, insert, update, remove } = useStudy()

  return (
    <Dialog title={lesson ? 'Editar aula' : 'Nova aula'} onClose={onClose}>
      <RecordForm
        onSubmit={async (values) => {
          const target = values.stageId!
          const fields = {
            stageId: target,
            title: values.title!,
            url: values.url || null,
            kind: values.kind as LessonKind,
            minutes: Math.round(Number(values.minutes)) || 0,
            source: values.source!,
            topics: values.topics!,
            why: values.why!,
            optional: values.optional === 'on',
          }
          const position = nextPosition(lessonsOf(data, target))
          const saved = lesson
            ? await update('lessons', lesson.id, {
                ...fields,
                ...(target === lesson.stageId ? {} : { position }),
              })
            : await insert('lessons', {
                id: crypto.randomUUID(),
                slidesUrl: null,
                status: 'todo',
                completedOn: null,
                lastStudiedAt: null,
                position,
                ...fields,
              })
          if (!saved) return 'Não foi salvo. Tente de novo.'
          onClose()
        }}
        onDelete={
          lesson &&
          (() => {
            void remove('lessons', lesson.id)
            onClose()
            onDeleted?.()
          })
        }
      >
        <label>
          Título
          <input name="title" required maxLength={300} defaultValue={lesson?.title} />
        </label>
        <label>
          Link
          <input
            name="url"
            type="url"
            pattern="https://.*"
            title="O link precisa começar com https://"
            placeholder="https://"
            defaultValue={lesson?.url ?? ''}
          />
        </label>
        <div className="columns">
          <label>
            Tipo
            <select name="kind" defaultValue={lesson?.kind ?? 'video'}>
              {Object.entries(KIND_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Duração em minutos
            <input name="minutes" type="number" min={0} defaultValue={lesson?.minutes || ''} />
          </label>
        </div>
        <label>
          Etapa
          <select name="stageId" defaultValue={stageId}>
            {sortedSubjects(data).map((subject) => (
              <optgroup key={subject.id} label={subject.title}>
                {stagesOf(data, subject.id).map(({ id, title }) => (
                  <option key={id} value={id}>
                    {title}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label>
          Fonte
          <input
            name="source"
            placeholder="Curso, autor ou canal"
            defaultValue={lesson?.source ?? ''}
          />
        </label>
        <label>
          Assuntos
          <input name="topics" defaultValue={lesson?.topics ?? ''} />
        </label>
        <label>
          Por que estudar
          <textarea name="why" defaultValue={lesson?.why ?? ''} />
        </label>
        <label className="check">
          <input name="optional" type="checkbox" defaultChecked={lesson?.optional} />
          Opcional, não conta no progresso
        </label>
        {lesson && (
          <MoveButtons
            collection="lessons"
            id={lesson.id}
            siblings={lessonsOf(data, lesson.stageId)}
          />
        )}
      </RecordForm>
    </Dialog>
  )
}
