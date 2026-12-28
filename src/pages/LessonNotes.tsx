import { useState } from 'react'
import { NoteFields } from '../components/NoteFields'
import { NoteList } from '../components/NoteList'
import { useStudy } from '../data/StudyContext'
import { useNoteDraft } from '../data/useNoteDraft'
import { newestFirst } from '../domain/notes'
import type { Lesson } from '../domain/types'

interface Props {
  lesson: Lesson
  subjectId: string | undefined
}

function Composer({ lesson, subjectId, onFinish }: Props & { onFinish: () => void }) {
  const { data } = useStudy()
  const { draft, change, save, failed, dirty, isStored } = useNoteDraft(undefined, {
    lessonId: lesson.id,
    subjectId: subjectId ?? null,
  })
  // A nota que está sendo escrita só entra na lista depois de terminada.
  const others = data.notes.filter(({ id, lessonId }) => lessonId === lesson.id && id !== draft.id)

  async function finish() {
    if (await save()) onFinish()
  }

  return (
    <>
      <NoteFields draft={draft} onChange={change} />
      <div className="row">
        {failed ? (
          <p role="alert">Não consegui salvar. Seu texto continua aqui.</p>
        ) : (
          <p className="muted" role="status">
            {dirty
              ? 'Salvando…'
              : isStored
                ? 'Salvo'
                : draft.kind === 'summary'
                  ? 'O resumo volta amanhã para revisar.'
                  : 'A nota se salva sozinha.'}
          </p>
        )}
        {(dirty || isStored) && <button onClick={() => void finish()}>Terminar nota</button>}
      </div>
      {others.length > 0 && <NoteList notes={newestFirst(others)} showOrigin={false} />}
    </>
  )
}

export function LessonNotes(props: Props) {
  const [count, setCount] = useState(0)
  return (
    <section className="card panel lesson-notes">
      <h2>Notas da aula</h2>
      <Composer key={count} {...props} onFinish={() => setCount(count + 1)} />
    </section>
  )
}
