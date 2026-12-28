import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { remoteFile } from './remoteFile'

const KB = 1024
const content = Uint8Array.from({ length: 3000 * KB + 7 }, (_, index) => (index * 31) % 251)

let ranges: [number, number][]
/** Muda a resposta de um pedido, para simular falhas. */
let answer: (url: string) => Response | undefined
let stop: AbortController

beforeEach(() => {
  vi.useFakeTimers()
  ranges = []
  answer = () => undefined
  stop = new AbortController()
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    const range = new Headers(init.headers).get('range')!
    const [begin, last] = range.replace('bytes=', '').split('-').map(Number) as [number, number]
    const special = answer(url)
    if (special) return special
    ranges.push([begin, last + 1])
    return new Response(content.slice(begin, last + 1), { status: 206 })
  })
})

afterEach(() => {
  stop.abort()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function open() {
  const onComplete = vi.fn()
  const getUrl = vi.fn(async () => `https://nuvem.example/${getUrl.mock.calls.length}`)
  const file = remoteFile({ size: content.length, getUrl, onComplete, signal: stop.signal })
  return { file, onComplete, getUrl }
}

it('traz só o trecho pedido, sem baixar a mesma parte duas vezes', async () => {
  const { file } = open()
  const begin = 1000 * KB + 5
  const [one, two] = await Promise.all([
    file.read(begin, begin + 50),
    file.read(begin + 10, begin + 90),
  ])
  expect(one).toEqual(content.slice(begin, begin + 50))
  expect(two).toEqual(content.slice(begin + 10, begin + 90))
  await file.read(begin, begin + 90)
  // O começo, o fim e a parte pedida.
  expect(ranges).toHaveLength(3)
})

it('completa o arquivo quando a leitura para, sem repetir o que já veio', async () => {
  const { file, onComplete } = open()
  await file.read(2000 * KB, 2001 * KB)
  expect(onComplete).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(5000)
  expect(onComplete).toHaveBeenCalledOnce()
  expect(Buffer.from(onComplete.mock.calls[0]![0]).equals(Buffer.from(content))).toBe(true)
  expect(ranges.reduce((sum, [begin, end]) => sum + end - begin, 0)).toBe(content.length)
})

it('pede outro endereço quando o primeiro vence', async () => {
  answer = (url) => (url.endsWith('/1') ? new Response(null, { status: 403 }) : undefined)
  const { file, getUrl } = open()
  expect(await file.read(500 * KB, 501 * KB)).toEqual(content.slice(500 * KB, 501 * KB))
  expect(getUrl.mock.calls.length).toBeGreaterThan(1)
})

it('avisa quando a leitura falha e consegue ler depois que a conexão volta', async () => {
  answer = () => Response.error()
  const { file, onComplete } = open()
  await expect(file.read(500 * KB, 501 * KB)).rejects.toThrow()
  answer = () => undefined
  expect(await file.read(500 * KB, 501 * KB)).toEqual(content.slice(500 * KB, 501 * KB))
  await vi.advanceTimersByTimeAsync(20_000)
  expect(onComplete).toHaveBeenCalledOnce()
})

it('para de baixar quando é cancelado', async () => {
  const { onComplete } = open()
  await vi.advanceTimersByTimeAsync(0)
  stop.abort()
  const before = ranges.length
  await vi.advanceTimersByTimeAsync(20_000)
  expect(ranges).toHaveLength(before)
  expect(onComplete).not.toHaveBeenCalled()
})
