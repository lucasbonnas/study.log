import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it, vi } from 'vitest'
import { App } from './App'
import { templates } from './content/templates'
import { addDays, toDay } from './domain/dates'
import type { Note } from './domain/types'
import { makeNote } from './test/fixtures'
import { memoryFiles } from './test/memoryFiles'
import { memoryRepository } from './test/memoryRepository'

const today = toDay(new Date())

async function setup(path: string, notes: Partial<Note>[] = []) {
  const repository = memoryRepository()
  await repository.importSubject(templates[0]!)
  repository.data.notes = notes.map(makeNote)
  const view = render(
    <MemoryRouter initialEntries={[path]}>
      <App userName="Lucas" repository={repository} files={memoryFiles()} onSignOut={() => {}} />
    </MemoryRouter>,
  )
  return { repository, ...view }
}

const click = async (name: string | RegExp) =>
  fireEvent.click(await screen.findByRole('button', { name }))
const write = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })

it('escreve um resumo ao lado da aula, já ligado a ela e na revisão', async () => {
  const { repository } = await setup('/trilhas/aula/tema-1-0-0')
  await screen.findByLabelText('Texto')
  write('Texto', 'O que é **atenção**')
  await click('Resumo')
  await click('Terminar nota')
  await waitFor(() => expect(screen.getByLabelText('Texto')).toHaveValue(''))
  expect(screen.getByRole('button', { name: /^O que é atenção/ })).toBeInTheDocument()
  expect(repository.data.notes).toMatchObject([
    {
      body: 'O que é **atenção**',
      kind: 'summary',
      lessonId: 'tema-1-0-0',
      subjectId: 'tema-1',
      reviewStep: 0,
      reviewDue: addDays(today, 1),
    },
  ])
})

it('não cria nota vazia', async () => {
  const { repository } = await setup('/notas')
  await click('Nova nota')
  await click('Fechar')
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(repository.data.notes).toEqual([])
})

it('salva sozinha enquanto a pessoa escreve', async () => {
  const { repository } = await setup('/notas')
  await click('Nova nota')
  write('Texto', 'primeira')
  await waitFor(() => expect(repository.data.notes).toHaveLength(1), { timeout: 2500 })
  write('Texto', 'segunda')
  await waitFor(() => expect(repository.data.notes[0]!.body).toBe('segunda'), { timeout: 2500 })
  expect(repository.data.notes).toHaveLength(1)
})

it('salva o que falta ao sair da aula no meio da escrita', async () => {
  const { repository } = await setup('/trilhas/aula/tema-1-0-0')
  await screen.findByLabelText('Texto')
  write('Texto', 'última frase')
  fireEvent.click(screen.getByRole('link', { name: 'Notas' }))
  await waitFor(() => expect(repository.data.notes).toMatchObject([{ body: 'última frase' }]))
})

it('uma nota excluída não volta', async () => {
  const { repository } = await setup('/notas', [{ title: 'Velha' }])
  await click(/Velha/)
  await click('Excluir')
  await click('Confirmar exclusão')
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(repository.data.notes).toEqual([])
})

it('guarda o texto na tela quando não consegue salvar', async () => {
  const { repository } = await setup('/notas')
  const { insert } = repository
  repository.insert = vi
    .fn()
    .mockRejectedValueOnce(new Error('sem rede'))
    .mockImplementation(insert)
  await click('Nova nota')
  write('Texto', 'não pode sumir')
  await click('Fechar')
  expect(await screen.findByText(/Seu texto continua aqui/)).toBeInTheDocument()
  expect(screen.getByLabelText('Texto')).toHaveValue('não pode sumir')
  await click('Fechar')
  await waitFor(() => expect(repository.data.notes).toMatchObject([{ body: 'não pode sumir' }]))
})

it('revisa: mostra a pergunta, depois a nota, e agenda a próxima', async () => {
  const review = { reviewStep: 1, reviewDue: today }
  const { repository } = await setup('/', [
    { id: '1', title: 'Atenção', body: 'resposta um', ...review },
    { id: '2', title: 'Tokens', body: 'resposta dois', ...review },
  ])
  await click('Revisar')
  expect(screen.queryByText('resposta um')).toBeNull()
  await click('Mostrar nota')
  expect(await screen.findByText('resposta um')).toBeInTheDocument()
  await click('Lembrei')
  expect(screen.queryByText('resposta dois')).toBeNull()
  await click('Mostrar nota')
  await click('Esqueci')
  expect(await screen.findByRole('dialog', { name: 'Revisão concluída' })).toBeInTheDocument()
  await waitFor(() =>
    expect(repository.data.notes).toMatchObject([
      { reviewStep: 2, reviewDue: addDays(today, 7) },
      { reviewStep: 0, reviewDue: addDays(today, 1) },
    ]),
  )
})

it('resolve uma dúvida e ela sai do painel', async () => {
  await setup('/', [{ kind: 'question', title: 'Por que dividir por raiz de d?' }])
  expect(await screen.findByRole('heading', { name: '1 dúvida em aberto' })).toBeInTheDocument()
  fireEvent.click(screen.getAllByRole('button', { name: /^Por que dividir/ })[0]!)
  await click('Marcar como resolvida')
  await click('Fechar')
  await waitFor(() => expect(screen.queryByRole('heading', { name: /em aberto/ })).toBeNull())
})

it('formata o Markdown sem executar HTML', async () => {
  const { container } = await setup('/notas', [
    { title: 'Título', body: '**forte** <img src=x onerror=alert(1)> [x](javascript:alert(1))' },
  ])
  await click(/^Nota\s*Título/)
  await waitFor(() =>
    expect(container.querySelector('.markdown strong')).toHaveTextContent('forte'),
  )
  expect(container.querySelector('.markdown img')).toBeNull()
  expect(container.querySelector('.markdown a')?.getAttribute('href')).not.toMatch(/javascript/)
})
