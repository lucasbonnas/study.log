import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { EmptyState } from '../components/EmptyState'
import { Icon } from '../components/Icon'
import { ProgressBar } from '../components/ProgressBar'
import { statusChange } from '../components/StatusPicker'
import { themed } from '../components/theme'
import { usePageTitle } from '../components/usePageTitle'
import { useStudy } from '../data/StudyContext'
import { BulkDialog } from '../dialogs/BulkDialog'
import { LessonFormDialog } from '../dialogs/LessonFormDialog'
import { StageDialog } from '../dialogs/StageDialog'
import { SubjectDialog } from '../dialogs/SubjectDialog'
import { finishDay, formatForecast, formatMinutes, toDay } from '../domain/dates'
import { lessonDetails, STATUS_LABEL } from '../domain/labels'
import { fold } from '../domain/text'
import {
  lessonsOf,
  lessonsOfSubject,
  progressOf,
  queueOf,
  remainingMinutes,
  requiredLessons,
  stagesOf,
  studiedMinutes,
} from '../domain/trails'
import type { Lesson, Stage, StudyData } from '../domain/types'
import { EmptyPage } from './EmptyPage'

type Opened =
  { dialog: 'subject' | 'new-stage' | 'bulk' } | { dialog: 'stage' | 'new-lesson'; stage: Stage }

/** A busca ignora acentos, como nas notas. */
const matches = (lesson: Lesson, search: string, status: string) =>
  (!status || lesson.status === status) &&
  fold([lesson.title, lesson.topics, lesson.source, lesson.why].join(' ')).includes(
    fold(search.trim()),
  )

function LessonItem({ lesson }: { lesson: Lesson }) {
  const { data, update } = useStudy()
  const done = lesson.status === 'done'
  return (
    <li className={`lesson ${lesson.status} ${lesson.kind === 'project' ? 'project' : ''}`}>
      <button
        className="check-button"
        role="checkbox"
        aria-checked={lesson.status === 'doing' ? 'mixed' : done}
        aria-label={`Concluir ${lesson.title}`}
        onClick={() => void update('lessons', lesson.id, statusChange(done ? 'todo' : 'done'))}
      />
      <Link className="lesson-title" to={`/trilhas/aula/${lesson.id}`}>
        {lesson.title}
        <small>{lessonDetails(lesson, studiedMinutes(data, lesson.id))}</small>
      </Link>
    </li>
  )
}

interface StageProps {
  stage: Stage
  number: number
  lessons: Lesson[]
  open: boolean
  onToggle: () => void
  onOpen: (opened: Opened) => void
}

function StageCard({ stage, number, lessons, open, onToggle, onOpen }: StageProps) {
  const { data } = useStudy()
  const all = lessonsOf(data, stage.id)
  const progress = progressOf(all)
  const video = requiredLessons(all).reduce((sum, lesson) => sum + lesson.minutes, 0)
  const finished = progress.total > 0 && progress.done === progress.total
  const groups = [
    lessons.filter((lesson) => !lesson.optional),
    lessons.filter((lesson) => lesson.optional),
  ] as const

  return (
    <section className="card stage">
      <button className="stage-header" aria-expanded={open} onClick={onToggle}>
        <span className={`stage-number ${finished ? 'finished' : ''}`}>
          {finished ? <Icon name="check" /> : number}
        </span>
        <span>
          <h2>{stage.title}</h2>
          <small className="stage-goal">
            {stage.goal} {video > 0 && `${formatMinutes(video)} de conteúdo.`}
          </small>
        </span>
        <span className="stage-progress">
          <small>
            {progress.done} de {progress.total}
          </small>
          <ProgressBar percent={progress.percent} label={`Progresso em ${stage.title}`} />
        </span>
        <Icon name="down" />
      </button>
      {open && (
        <>
          {groups.map(
            (group, index) =>
              group.length > 0 && (
                <div key={index}>
                  {index === 1 && <h3>Para aprofundar</h3>}
                  <ul>
                    {group.map((lesson) => (
                      <LessonItem key={lesson.id} lesson={lesson} />
                    ))}
                  </ul>
                </div>
              ),
          )}
          <div className="row start">
            <button className="quiet" onClick={() => onOpen({ dialog: 'new-lesson', stage })}>
              Adicionar aula
            </button>
            <button className="quiet" onClick={() => onOpen({ dialog: 'stage', stage })}>
              Editar etapa
            </button>
          </div>
        </>
      )}
    </section>
  )
}

/** A etapa em estudo, sugerida ao adicionar várias aulas. */
const currentStage = (data: StudyData, subjectId: string) =>
  queueOf(data, subjectId)[0]?.stageId ?? stagesOf(data, subjectId)[0]?.id

export function SubjectPage() {
  const { subjectId = '' } = useParams()
  const { data } = useStudy()
  const location = useLocation()
  const navigate = useNavigate()
  // Tudo começa recolhido. O que for aberto fica no histórico, para voltar de uma aula com as
  // mesmas etapas abertas.
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [opened, setOpened] = useState<Opened | null>(null)
  const close = () => setOpened(null)

  const subject = data.subjects.find(({ id }) => id === subjectId)
  usePageTitle(subject?.title ?? 'Trilha não encontrada')
  if (!subject) return <EmptyPage title="Trilha não encontrada" to="/trilhas" section="Trilhas" />

  const stages = stagesOf(data, subjectId)
  const all = lessonsOfSubject(data, subjectId)
  const progress = progressOf(all)
  const remaining = remainingMinutes(data, all)
  const goal = data.settings.weeklyGoalMinutes
  const today = toDay(new Date())
  const next = queueOf(data, subjectId)[0]
  // Só a etapa da próxima aula começa aberta. Depois vale o que a pessoa abriu ou fechou.
  const open = (location.state as { open?: string[] } | null)?.open ?? (next ? [next.stageId] : [])
  const filtering = Boolean(search.trim() || status)
  const clearFilter = () => {
    setSearch('')
    setStatus('')
  }
  const toggle = (id: string) =>
    void navigate(location, {
      replace: true,
      state: { open: open.includes(id) ? open.filter((other) => other !== id) : [...open, id] },
    })
  const visible = stages
    .map((stage, index) => ({
      stage,
      number: index + 1,
      lessons: lessonsOf(data, stage.id).filter((lesson) => matches(lesson, search, status)),
    }))
    .filter(({ lessons }) => !filtering || lessons.length)

  return (
    <div style={themed(subject.color)}>
      <Link className="back" to="/trilhas">
        <Icon name="back" />
        Trilhas
      </Link>
      <header className="page-header">
        <div>
          <h1>{subject.title}</h1>
          <p className="muted">{subject.goal}</p>
        </div>
        <button className="quiet edit" onClick={() => setOpened({ dialog: 'subject' })}>
          <Icon name="edit" />
          <span>Editar trilha</span>
        </button>
      </header>
      <div className="card tinted subject-progress">
        <div className="row">
          <div>
            <h2>{next?.title ?? (progress.total ? 'Essencial concluído' : 'Sem aulas ainda')}</h2>
            {next && <p>{lessonDetails(next, studiedMinutes(data, next.id))}</p>}
          </div>
          {next && (
            <Link className="button light" to={`/trilhas/aula/${next.id}`}>
              Continuar
            </Link>
          )}
        </div>
        <ProgressBar percent={progress.percent} label={`Progresso em ${subject.title}`} />
        <small>
          {progress.done} de {progress.total} essenciais concluídas
          {remaining > 0 &&
            `. Faltam ${formatMinutes(remaining)}. Com ${formatMinutes(goal)} por semana só nesta trilha, você termina em ${formatForecast(finishDay(remaining, goal, today), today)}.`}
        </small>
      </div>
      {stages.length > 0 && (
        <div className="filters">
          <input
            type="search"
            aria-label="Filtrar aulas"
            placeholder="Buscar"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <select
            aria-label="Situação"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="">Tudo</option>
            {Object.entries(STATUS_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      )}
      {visible.map((item) => (
        <StageCard
          key={item.stage.id}
          {...item}
          open={filtering || open.includes(item.stage.id)}
          onToggle={() => !filtering && toggle(item.stage.id)}
          onOpen={setOpened}
        />
      ))}
      {!visible.length &&
        (filtering ? (
          <EmptyState icon="search" title="Nenhuma aula encontrada">
            Tente outra palavra ou outra situação.
            <button onClick={clearFilter}>Limpar filtro</button>
          </EmptyState>
        ) : (
          <EmptyState icon="trails" title="Esta trilha ainda está vazia">
            Crie a primeira etapa e depois adicione as aulas dela.
          </EmptyState>
        ))}
      {!filtering && (
        <div className="row start subject-actions">
          <button onClick={() => setOpened({ dialog: 'new-stage' })}>
            <Icon name="plus" />
            Nova etapa
          </button>
          {stages.length > 0 && (
            <button onClick={() => setOpened({ dialog: 'bulk' })}>Adicionar várias aulas</button>
          )}
        </div>
      )}

      {opened?.dialog === 'subject' && <SubjectDialog subject={subject} onClose={close} />}
      {opened?.dialog === 'new-stage' && <StageDialog subjectId={subjectId} onClose={close} />}
      {opened?.dialog === 'bulk' && (
        <BulkDialog subjectId={subjectId} stageId={currentStage(data, subjectId)} onClose={close} />
      )}
      {opened?.dialog === 'stage' && (
        <StageDialog
          stage={data.stages.find(({ id }) => id === opened.stage.id)}
          subjectId={subjectId}
          onClose={close}
        />
      )}
      {opened?.dialog === 'new-lesson' && (
        <LessonFormDialog stageId={opened.stage.id} onClose={close} />
      )}
    </div>
  )
}
