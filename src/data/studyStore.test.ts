import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { makeNote } from '../test/fixtures'
import { memoryRepository } from '../test/memoryRepository'
import { createStudyStore } from './studyStore'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

const LATER = 3 * 60 * 1000

async function setup() {
  const repository = memoryRepository()
  const store = createStudyStore(repository)
  await store.reload()
  const titles = () => store.getState().data!.notes.map(({ title }) => title)
  return { repository, store, titles }
}

it('traz o que mudou em outro aparelho, mas não a toda hora', async () => {
  const { repository, store, titles } = await setup()
  repository.data.notes.push(makeNote({ title: 'do celular' }))
  await store.refresh()
  expect(titles()).toEqual([])
  vi.advanceTimersByTime(LATER)
  await store.refresh()
  expect(titles()).toEqual(['do celular'])
})

it('não apaga da tela o que mudou aqui durante a busca', async () => {
  const { repository, store, titles } = await setup()
  vi.advanceTimersByTime(LATER)
  const old = structuredClone(repository.data)
  repository.load = async () => {
    await store.actions.insert('notes', makeNote({ title: 'nova' }))
    return old
  }
  await store.refresh()
  expect(titles()).toEqual(['nova'])
})

it('sem rede, fica com o que já tem e não mostra erro', async () => {
  const { repository, store } = await setup()
  vi.advanceTimersByTime(LATER)
  repository.load = vi.fn().mockRejectedValue(new Error('sem rede'))
  await store.refresh()
  expect(store.getState()).toMatchObject({ error: null, data: { notes: [] } })
})
