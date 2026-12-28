// @vitest-environment node
import { afterEach, expect, it, vi } from 'vitest'
import { handleFile } from './fileService'

const ID = '0b9f3c1e-1111-4222-8333-444455556666'
const env = {
  VITE_NEON_DATA_API_URL: 'https://db.example/rest/v1',
  STORAGE_ENDPOINT: 'https://storage.example',
  STORAGE_REGION: 'us-east-1',
  STORAGE_ACCESS_KEY_ID: 'chave-de-teste',
  STORAGE_SECRET_ACCESS_KEY: 'segredo-de-teste',
}

const call = (method: string, { id = ID, token = 'Bearer jwt', vars = env as object } = {}) =>
  handleFile(
    new Request(`https://app.example/api/files?id=${id}`, {
      method,
      headers: token ? { authorization: token } : {},
    }),
    vars as Record<string, string>,
  )

function mockFetch(rows: unknown[], { storageStatus = 204 } = {}) {
  const calls: string[] = []
  vi.stubGlobal('fetch', async (input: Request | string, init?: RequestInit) => {
    const { url, method, headers } = new Request(input, init)
    calls.push(`${method} ${url}`)
    if (url.startsWith(env.STORAGE_ENDPOINT)) return new Response(null, { status: storageStatus })
    expect(headers.get('authorization')).toBe('Bearer jwt')
    return method === 'GET' ? Response.json(rows) : new Response(null, { status: 204 })
  })
  return calls
}

afterEach(() => vi.unstubAllGlobals())

it('assina um endereço temporário sem revelar o segredo', async () => {
  mockFetch([{ status: 'ready', size_bytes: 1234 }])
  const { url, size } = await (await call('GET')).json()
  expect(size).toBe(1234)
  const signed = new URL(url)
  expect(signed.origin + signed.pathname).toBe(`https://storage.example/pdfs/${ID}`)
  expect(signed.searchParams.get('X-Amz-Expires')).toBe('300')
  expect(signed.searchParams.get('X-Amz-Signature')).toMatch(/^[0-9a-f]{64}$/)
  expect(url).not.toContain(env.STORAGE_SECRET_ACCESS_KEY)
})

it('só deixa enviar um arquivo que ainda não está pronto', async () => {
  mockFetch([{ status: 'pending' }])
  expect((await call('POST')).status).toBe(200)
  mockFetch([{ status: 'ready' }])
  expect((await call('POST')).status).toBe(409)
})

it('não assina nada para arquivo de outra pessoa, que o banco não mostra', async () => {
  const calls = mockFetch([])
  for (const method of ['GET', 'POST', 'DELETE']) expect((await call(method)).status).toBe(404)
  expect(calls.some((c) => c.includes('storage.example'))).toBe(false)
})

it('recusa pedido sem login, com id inválido ou sem configuração', async () => {
  const calls = mockFetch([{ status: 'ready' }])
  expect((await call('GET', { token: '' })).status).toBe(401)
  expect((await call('GET', { id: '../outro' })).status).toBe(400)
  expect((await call('GET', { vars: {} })).status).toBe(503)
  expect(calls).toEqual([])
})

it('apaga o objeto antes do registro e mantém o registro se falhar', async () => {
  const done = mockFetch([{ status: 'ready' }])
  expect((await call('DELETE')).status).toBe(204)
  expect(done.slice(1)).toEqual([
    `DELETE https://storage.example/pdfs/${ID}`,
    `DELETE https://db.example/rest/v1/files?id=eq.${ID}`,
  ])
  const failed = mockFetch([{ status: 'ready' }], { storageStatus: 403 })
  expect((await call('DELETE')).status).toBe(502)
  expect(failed).toHaveLength(2)
})
