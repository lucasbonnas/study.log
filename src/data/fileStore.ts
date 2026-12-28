import { createContext, useContext } from 'react'
import type { NeonClient } from './neon'

export const MAX_FILE_SIZE = 100 * 1024 * 1024
const CACHE = 'studylog-pdfs'

export interface FileStore {
  /** Devolve o id do arquivo guardado. */
  upload(file: File, onProgress: (percent: number) => void): Promise<string>
  download(fileId: string): Promise<ArrayBuffer>
  remove(fileId: string): Promise<void>
  /** Apaga as cópias guardadas neste aparelho. */
  clearCache(): Promise<void>
}

/** Erro com uma mensagem pronta para mostrar. */
export class FileError extends Error {}

export const FileStoreContext = createContext<FileStore | null>(null)

export function useFiles(): FileStore {
  const files = useContext(FileStoreContext)
  if (!files) throw new Error('useFiles precisa estar dentro de FileStoreContext')
  return files
}

export async function checkPdf(file: File): Promise<string | undefined> {
  if (file.size > MAX_FILE_SIZE) return 'O PDF pode ter até 100 MB.'
  const start = await file.slice(0, 1024).text()
  if (!start.includes('%PDF-')) return 'Este arquivo não é um PDF.'
}

/** Usa XMLHttpRequest porque fetch não informa o andamento do envio. */
const send = (url: string, file: File, onProgress: (percent: number) => void) =>
  new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest()
    request.open('PUT', url)
    request.setRequestHeader('Content-Type', 'application/pdf')
    request.upload.onprogress = ({ loaded, total }) =>
      onProgress(Math.round((loaded / total) * 100))
    request.onload = () => (request.status < 300 ? resolve() : reject(new Error('Envio recusado')))
    request.onerror = () => reject(new Error('Sem conexão'))
    request.send(file)
  })

export function neonFileStore(client: NeonClient): FileStore {
  async function api(method: 'GET' | 'POST' | 'DELETE', id: string) {
    const { data } = await client.auth.getSession()
    const response = await fetch(`/api/files?id=${id}`, {
      method,
      headers: { authorization: `Bearer ${data?.session?.token}` },
    })
    if (response.status === 503)
      throw new FileError('O armazenamento de PDFs ainda não foi configurado no servidor.')
    return response
  }

  async function temporaryUrl(method: 'GET' | 'POST', id: string): Promise<string> {
    const response = await api(method, id)
    if (!response.ok) throw new Error('Endereço recusado')
    return ((await response.json()) as { url: string }).url
  }

  async function remove(id: string) {
    const response = await api('DELETE', id)
    // 404: já foi apagado antes.
    if (!response.ok && response.status !== 404) throw new Error('Exclusão recusada')
    await (await openCache())?.delete(cacheKey(id))
  }

  return {
    async upload(file, onProgress) {
      const id = crypto.randomUUID()
      const row = { id, name: file.name.slice(0, 255), size_bytes: file.size }
      const created = await client.from('files').insert(row)
      if (created.error) throw new Error(created.error.message)
      try {
        await send(await temporaryUrl('POST', id), file, onProgress)
        const ready = await client.from('files').update({ status: 'ready' }).eq('id', id)
        if (ready.error) throw new Error(ready.error.message)
      } catch (error) {
        await remove(id).catch(() => {})
        throw error
      }
      return id
    },

    async download(id) {
      const cache = await openCache()
      const saved = await cache?.match(cacheKey(id))
      if (saved) return saved.arrayBuffer()
      const response = await fetch(await temporaryUrl('GET', id))
      if (!response.ok) throw new Error('Arquivo indisponível')
      const bytes = await response.arrayBuffer()
      // Sem espaço no aparelho, o PDF abre do mesmo jeito; só não fica guardado.
      await cache?.put(cacheKey(id), new Response(bytes.slice(0))).catch(() => {})
      return bytes
    },

    remove,
    clearCache: async () => {
      if ('caches' in globalThis) await caches.delete(CACHE)
    },
  }
}

const cacheKey = (id: string) => `/pdfs/${id}`

async function openCache(): Promise<Cache | undefined> {
  try {
    return await caches.open(CACHE)
  } catch {
    // Navegação privada e conexões sem HTTPS não têm esse recurso.
    return undefined
  }
}
