import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { App } from './App'
import { templates, type Template } from './content/templates'
import type { StudyRepository } from './data/repository'
import { addDays, toDay } from './domain/dates'
import { memoryFiles } from './test/memoryFiles'
import { memoryRepository } from './test/memoryRepository'

const today = toDay(new Date())
const FIRST_LESSON = 'Transformers, a tecnologia por trás dos LLMs'

/** Trilha só dos testes, para que mudanças no modelo do app não os quebrem. */
const TRAIL: Template = {
  title: 'AI Engineering',
  goal: '',
  color: '#0b6467',
  stages: [
    {
      title: 'Intuição: o que é um LLM',
      goal: '',
      lessons: [
        {
          title: FIRST_LESSON,
          kind: 'video',
          minutes: 27,
          optional: false,
          url: 'https://www.youtube.com/watch?v=wjZofJX0v4M',
        },
        {
          title: 'Atenção em Transformers, passo a passo',
          kind: 'video',
          minutes: 26,
          optional: false,
        },
      ],
    },
    {
      title: 'Treino e fine-tuning',
      goal: '',
      lessons: [
        {
          title: 'Aula 3: LLM training',
          kind: 'video',
          minutes: 105,
          optional: false,
          topics: 'Pré-treino, LoRA, RLHF',
        },
      ],
    },
  ],
}

const requiredInTemplate = templates[0]!.stages
  .flatMap((stage) => stage.lessons)
  .filter((lesson) => !lesson.optional).length

const open = (path: string, repository: StudyRepository) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App
        userName="Lucas Bonnas"
        repository={repository}
        files={memoryFiles()}
        onSignOut={() => {}}
      />
    </MemoryRouter>,
  )

async function withTemplate() {
  const repository = memoryRepository()
  await repository.importSubject(TRAIL)
  return repository
}

const click = async (name: string | RegExp) =>
  fireEvent.click(await screen.findByRole('button', { name }))
const fill = (label: string | RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
const dialog = (name: string) => within(screen.getByRole('dialog', { name }))

describe('trilhas', () => {
  it('cria a trilha pelo modelo e mostra o cartão', async () => {
    open('/trilhas', memoryRepository())
    await click('Começar esta trilha')
    expect(
      await within(await screen.findByRole('main')).findByRole('link', { name: /AI Engineering/ }),
    ).toHaveTextContent(`0 de ${requiredInTemplate}`)
    expect(screen.queryByRole('button', { name: 'Começar esta trilha' })).toBeNull()
  })

  it('monta uma trilha do zero: nome, etapa e aulas em lote', async () => {
    const repository = memoryRepository()
    open('/trilhas', repository)
    await click('Nova trilha')
    fill('Nome', 'Banco de Dados')
    await click('Salvar')
    expect(await screen.findByRole('heading', { name: 'Banco de Dados' })).toBeInTheDocument()
    await click('Nova etapa')
    fill('Nome', 'Modelagem')
    await click('Salvar')
    await click('Adicionar várias aulas')
    fill(/Uma aula por linha/, 'Aula A | https://youtu.be/x\nLer B')
    await click('Adicionar')
    await waitFor(() => expect(repository.data.lessons).toHaveLength(2))
    expect(repository.data.lessons.map((l) => [l.title, l.kind, l.position])).toEqual([
      ['Aula A', 'video', 1],
      ['Ler B', 'reading', 2],
    ])
  })

  it('abre só com a etapa atual aberta', async () => {
    const repository = await withTemplate()
    repository.data.lessons
      .slice(0, 2)
      .forEach((lesson) => Object.assign(lesson, { status: 'done', completedOn: today }))
    open('/trilhas/tema-1', repository)
    const first = await screen.findByRole('button', { name: /Intuição/ })
    const second = screen.getByRole('button', { name: /^2/ })
    expect(first).toHaveAttribute('aria-expanded', 'false')
    expect(second).toHaveAttribute('aria-expanded', 'true')
    fireEvent.click(second)
    await waitFor(() => expect(second).toHaveAttribute('aria-expanded', 'false'))
    fireEvent.click(first)
    expect(
      await screen.findByRole('link', { name: new RegExp(`^${FIRST_LESSON}`) }),
    ).toBeInTheDocument()
  })

  it('muda a situação e guarda o dia da conclusão', async () => {
    const repository = await withTemplate()
    open('/trilhas/tema-1', repository)
    const check = await screen.findByRole('checkbox', { name: `Concluir ${FIRST_LESSON}` })
    fireEvent.click(check)
    await waitFor(() =>
      expect(repository.data.lessons[0]).toMatchObject({ status: 'done', completedOn: today }),
    )
    fireEvent.click(check)
    await waitFor(() =>
      expect(repository.data.lessons[0]).toMatchObject({ status: 'todo', completedOn: null }),
    )
  })

  it('edita e reordena uma aula', async () => {
    const repository = await withTemplate()
    open('/trilhas/tema-1', repository)
    fireEvent.click(await screen.findByRole('link', { name: new RegExp(`^${FIRST_LESSON}`) }))
    await click('Editar aula')
    const form = dialog('Editar aula')
    fireEvent.click(form.getByRole('button', { name: 'Descer' }))
    fireEvent.change(form.getByLabelText('Título'), { target: { value: 'Novo título' } })
    fireEvent.click(form.getByRole('button', { name: 'Salvar' }))
    await waitFor(() =>
      expect(repository.data.lessons[0]).toMatchObject({ title: 'Novo título', position: 2 }),
    )
    expect(repository.data.lessons[1]!.position).toBe(1)
  })

  it('só exclui depois de confirmar, e leva junto etapas e aulas', async () => {
    const repository = await withTemplate()
    open('/trilhas/tema-1', repository)
    await click('Editar trilha')
    await click('Excluir')
    expect(repository.data.subjects).toHaveLength(1)
    await click('Confirmar exclusão')
    await waitFor(() => expect(repository.data.lessons).toHaveLength(0))
    expect(await screen.findByRole('button', { name: 'Começar esta trilha' })).toBeInTheDocument()
  })

  it('filtra as aulas em todas as etapas', async () => {
    open('/trilhas/tema-1', await withTemplate())
    fireEvent.change(await screen.findByLabelText('Filtrar aulas'), { target: { value: 'lora' } })
    expect(screen.getByRole('link', { name: /^Aula 3: LLM training/ })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: new RegExp(`^${FIRST_LESSON}`) })).toBeNull()
  })

  it('ignora acentos no filtro', async () => {
    open('/trilhas/tema-1', await withTemplate())
    fireEvent.change(await screen.findByLabelText('Filtrar aulas'), {
      target: { value: 'atencao em transformers' },
    })
    expect(screen.getByRole('link', { name: /^Atenção em Transformers/ })).toBeInTheDocument()
  })

  it('avisa quando a trilha não existe', async () => {
    open('/trilhas/nada', memoryRepository())
    expect(
      await screen.findByRole('heading', { name: 'Trilha não encontrada' }),
    ).toBeInTheDocument()
  })
})

describe('aula', () => {
  it('mostra o vídeo dentro do app e leva para a próxima', async () => {
    open('/trilhas/aula/tema-1-0-0', await withTemplate())
    expect(await screen.findByTitle(FIRST_LESSON)).toHaveAttribute(
      'src',
      'https://www.youtube-nocookie.com/embed/wjZofJX0v4M',
    )
    fireEvent.click(screen.getByRole('link', { name: /^Próxima/ }))
    expect(
      await screen.findByRole('heading', { level: 1, name: /^Atenção em Transformers/ }),
    ).toBeInTheDocument()
  })

  it('volta para a trilha com a etapa da aula aberta', async () => {
    open('/trilhas/aula/tema-1-1-0', await withTemplate())
    fireEvent.click(await screen.findByRole('link', { name: 'AI Engineering' }))
    expect(await screen.findByRole('button', { name: /^2/ })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    expect(screen.getByRole('button', { name: /^1/ })).toHaveAttribute('aria-expanded', 'false')
  })

  it('excluir a aula volta para a trilha', async () => {
    const repository = await withTemplate()
    open('/trilhas/aula/tema-1-0-0', repository)
    await click('Editar aula')
    await click('Excluir')
    await click('Confirmar exclusão')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'AI Engineering' }),
    ).toBeInTheDocument()
    expect(repository.data.lessons.some(({ id }) => id === 'tema-1-0-0')).toBe(false)
  })
})

describe('modo teatro', () => {
  it('liga sem recarregar o vídeo e vale para a próxima visita', async () => {
    localStorage.clear()
    const repository = await withTemplate()
    const { unmount } = open('/trilhas/aula/tema-1-0-0', repository)
    const video = await screen.findByTitle(FIRST_LESSON)
    await click('Modo teatro')
    expect(screen.getByTitle(FIRST_LESSON)).toBe(video)
    unmount()
    open('/trilhas/aula/tema-1-0-0', repository)
    await click('Sair do modo teatro')
    fireEvent.keyDown(document.body, { key: 't' })
    expect(await screen.findByRole('button', { name: 'Sair do modo teatro' })).toBeInTheDocument()
    fireEvent.keyDown(screen.getByLabelText('Título'), { key: 't' })
    expect(screen.getByRole('button', { name: 'Sair do modo teatro' })).toBeInTheDocument()
    localStorage.clear()
  })

  it('não aparece em aulas sem vídeo no app', async () => {
    open('/trilhas/aula/tema-1-0-1', await withTemplate())
    await screen.findByRole('heading', { level: 1 })
    expect(screen.queryByRole('button', { name: 'Modo teatro' })).toBeNull()
  })
})

describe('painel', () => {
  it('cumprimenta pelo primeiro nome e mostra a aula atual e a fila', async () => {
    open('/', await withTemplate())
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(/, Lucas$/)
    expect(screen.getByRole('heading', { name: FIRST_LESSON })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /^Atenção em Transformers/ })).toBeInTheDocument()
  })

  it('soma a semana, a sequência e respeita a meta', async () => {
    const repository = await withTemplate()
    repository.data.sessions = [today, addDays(today, -1)].map((studiedOn, i) => ({
      id: String(i),
      lessonId: null,
      bookId: null,
      studiedOn,
      minutes: 60,
    }))
    open('/', repository)
    expect(await screen.findByText('2 dias seguidos')).toBeInTheDocument()
    await click('Mudar')
    fill('Horas por semana', '10')
    await click('Salvar')
    await waitFor(() => expect(repository.data.settings.weeklyGoalMinutes).toBe(600))
  })

  it('cronometra uma aula, salva a sessão e conclui a aula', async () => {
    const repository = await withTemplate()
    open('/', repository)
    fireEvent.click(await screen.findByRole('link', { name: 'Começar aula' }))
    await click('Cronometrar')
    await waitFor(() => expect(repository.data.lessons[0]!.status).toBe('doing'))
    await click(/^Parar/)
    fill('Minutos estudados', '25')
    fireEvent.click(screen.getByLabelText('Concluí esta aula'))
    await click('Salvar')
    await waitFor(() => expect(repository.data.settings.timerStartedAt).toBeNull())
    expect(repository.data.sessions).toMatchObject([
      { minutes: 25, studiedOn: today, lessonId: 'tema-1-0-0' },
    ])
    expect(repository.data.lessons[0]!.status).toBe('done')
    expect(screen.queryByRole('button', { name: /^Parar/ })).toBeNull()
  })
})

describe('trilha em foco', () => {
  it('troca a aula do painel e guarda a escolha', async () => {
    const repository = await withTemplate()
    await repository.importSubject({
      ...TRAIL,
      title: 'MLOps',
      stages: [
        { ...TRAIL.stages[1]!, lessons: [{ ...TRAIL.stages[1]!.lessons[0]!, title: 'CI' }] },
      ],
    })
    open('/', repository)
    await click('MLOps')
    expect(await screen.findByRole('heading', { name: 'CI' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'MLOps' })).toHaveAttribute('aria-pressed', 'true')
    expect(repository.data.settings.focusSubjectId).toBe(repository.data.subjects[1]!.id)
  })
})

describe('tempo de estudo', () => {
  it('pausa e continua o cronômetro', async () => {
    const repository = await withTemplate()
    const startedAt = new Date(Date.now() - 20 * 60_000).toISOString()
    Object.assign(repository.data.settings, { timerStartedAt: startedAt })
    open('/', repository)
    await click('Pausar')
    expect(await screen.findByText('Em pausa')).toBeInTheDocument()
    expect(repository.data.settings.timerPausedAt).not.toBeNull()
    await click('Continuar')
    await waitFor(() => expect(repository.data.settings.timerPausedAt).toBeNull())
    expect(screen.getByRole('button', { name: /^Parar 20:/ })).toBeInTheDocument()
  })

  it('avisa quando o cronômetro parece esquecido', async () => {
    const repository = await withTemplate()
    const startedAt = new Date(Date.now() - 4 * 60 * 60_000).toISOString()
    Object.assign(repository.data.settings, { timerStartedAt: startedAt })
    open('/', repository)
    expect(await screen.findByText('Ainda está estudando?')).toBeInTheDocument()
    await click(/^Parar/)
    expect(screen.getByText(/passou de 3 horas/)).toBeInTheDocument()
  })

  it('registra à mão o tempo de uma aula e mostra o progresso', async () => {
    const repository = await withTemplate()
    open('/trilhas/aula/tema-1-0-0', repository)
    await click('Registrar tempo')
    fill('Minutos estudados', '9')
    await click('Salvar')
    expect(await screen.findByText('Vídeo, 9 min de 27 min')).toBeInTheDocument()
    expect(repository.data.sessions).toMatchObject([{ lessonId: 'tema-1-0-0', minutes: 9 }])
    expect(repository.data.lessons[0]!.status).toBe('doing')
  })
})

describe('conta', () => {
  it('abre o menu na barra lateral e sai com Esc', async () => {
    open('/', await withTemplate())
    const account = await screen.findByRole('button', { name: /^Lucas Bonnas/ })
    fireEvent.click(account)
    expect(screen.getByRole('button', { name: 'Sair da conta' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Baixar backup completo/ })).toBeInTheDocument()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('button', { name: 'Sair da conta' })).toBeNull()
  })
})

describe('sessões', () => {
  it('lista também as aulas concluídas sem cronômetro, com o total do dia', async () => {
    const repository = await withTemplate()
    Object.assign(repository.data.lessons[0]!, { status: 'done', completedOn: today })
    repository.data.sessions = [
      { id: 'x', lessonId: null, bookId: null, studiedOn: today, minutes: 33 },
    ]
    open('/', repository)
    await click('Sessões')
    const list = dialog('Sessões de estudo')
    expect(list.getByRole('heading', { name: /^Hoje\s*1h$/ })).toBeInTheDocument()
    expect(list.getByRole('link', { name: FIRST_LESSON })).toBeInTheDocument()
    expect(list.getByText('27 min, aula concluída sem cronômetro')).toBeInTheDocument()
  })
})

describe('busca geral', () => {
  it('abre pelo teclado e leva até a aula', async () => {
    open('/notas', await withTemplate())
    await screen.findByRole('heading', { level: 1 })
    fireEvent.keyDown(document, { key: 'k', metaKey: true })
    fill('Buscar em tudo', 'atencao')
    await click(/^Atenção em Transformers/)
    expect(
      await screen.findByRole('heading', { level: 1, name: /^Atenção em Transformers/ }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('searchbox', { name: 'Buscar em tudo' })).toBeNull()
  })
})

describe('falhas', () => {
  it('desfaz a mudança e avisa quando o banco recusa', async () => {
    const repository = await withTemplate()
    repository.update = vi.fn().mockRejectedValue(new Error('sem rede'))
    open('/trilhas/tema-1', repository)
    fireEvent.click(await screen.findByRole('checkbox', { name: `Concluir ${FIRST_LESSON}` }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Não consegui salvar')
    expect(screen.getByRole('checkbox', { name: `Concluir ${FIRST_LESSON}` })).not.toBeChecked()
  })

  it('traz tudo de volta quando a exclusão falha', async () => {
    const repository = await withTemplate()
    repository.remove = vi.fn().mockRejectedValue(new Error('sem rede'))
    open('/trilhas/tema-1', repository)
    await click('Editar trilha')
    await click('Excluir')
    await click('Confirmar exclusão')
    expect(
      await within(await screen.findByRole('main')).findByRole('link', { name: /AI Engineering/ }),
    ).toHaveTextContent('0 de 3')
  })

  it('permite tentar de novo quando o carregamento falha', async () => {
    const repository = await withTemplate()
    const { load } = repository
    repository.load = vi.fn().mockRejectedValueOnce(new Error('x')).mockImplementation(load)
    open('/trilhas', repository)
    await click('Tentar de novo')
    expect(
      await within(await screen.findByRole('main')).findByRole('link', { name: /AI Engineering/ }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
