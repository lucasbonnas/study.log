import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it, vi } from 'vitest'
import { App } from './App'
import { templates } from './content/templates'
import type { StudyRepository } from './data/repository'
import { memoryRepository } from './test/memoryRepository'

const open = (path: string, repository: StudyRepository) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App userName="Lucas Bonnas" repository={repository} onSignOut={() => {}} />
    </MemoryRouter>,
  )

async function withTemplate() {
  const repository = memoryRepository()
  await repository.importSubject(templates[0]!)
  return repository
}

it('cria a trilha pelo modelo e mostra o cartão', async () => {
  open('/trilhas', memoryRepository())
  fireEvent.click(await screen.findByRole('button', { name: 'Começar esta trilha' }))
  expect(await screen.findByRole('link', { name: /AI Engineering/ })).toHaveTextContent('0 de 42')
  expect(screen.queryByRole('button', { name: 'Começar esta trilha' })).toBeNull()
})

it('cumprimenta pelo primeiro nome e sugere a próxima aula', async () => {
  open('/', await withTemplate())
  expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(/, Lucas$/)
  expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
    'Transformers, a tecnologia por trás dos LLMs',
  )
})

it('salva a situação da aula', async () => {
  const repository = await withTemplate()
  open('/trilhas/tema-1', repository)
  fireEvent.change(await screen.findByLabelText(/^Situação de Transformers, a tecnologia/), {
    target: { value: 'done' },
  })
  expect(screen.getByText(/1 de 3/)).toBeInTheDocument()
  await waitFor(async () => {
    const [subject] = await repository.loadSubjects()
    expect(subject!.stages[0]!.lessons[0]!.status).toBe('done')
  })
})

it('desfaz a mudança e avisa quando o banco recusa', async () => {
  const repository = await withTemplate()
  repository.setLessonStatus = vi.fn().mockRejectedValue(new Error('sem rede'))
  open('/trilhas/tema-1', repository)
  const select = await screen.findByLabelText(/^Situação de Transformers, a tecnologia/)
  fireEvent.change(select, { target: { value: 'done' } })
  expect(await screen.findByRole('alert')).toHaveTextContent('Não consegui salvar')
  expect(select).toHaveValue('todo')
})

it('permite tentar de novo quando o carregamento falha', async () => {
  const repository = await withTemplate()
  const load = repository.loadSubjects
  repository.loadSubjects = vi.fn().mockRejectedValueOnce(new Error('x')).mockImplementation(load)
  open('/trilhas', repository)
  fireEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }))
  expect(await screen.findByRole('link', { name: /AI Engineering/ })).toBeInTheDocument()
  expect(screen.queryByRole('alert')).toBeNull()
})

it('avisa quando o tema não existe', async () => {
  open('/trilhas/nada', memoryRepository())
  expect(await screen.findByRole('heading', { name: 'Tema não encontrado' })).toBeInTheDocument()
})
