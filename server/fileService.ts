import { AwsClient } from 'aws4fetch'

/** Tempo de vida dos endereços temporários, em segundos. */
const UPLOAD_EXPIRES = 15 * 60
const DOWNLOAD_EXPIRES = 5 * 60
const BUCKET = 'pdfs'
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

type Env = Record<string, string | undefined>

const reply = (status: number, body: object) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

/**
 * Entrega endereços temporários para enviar e abrir PDFs, e apaga arquivos.
 *
 * O navegador nunca recebe a chave do armazenamento. Quem confere o dono do arquivo é o
 * próprio banco: a consulta usa o token da pessoa, e as regras de acesso só mostram o que é dela.
 */
export async function handleFile(request: Request, env: Env): Promise<Response> {
  const {
    VITE_NEON_DATA_API_URL: dataApi,
    STORAGE_ENDPOINT: endpoint,
    STORAGE_REGION: region,
    STORAGE_ACCESS_KEY_ID: accessKeyId,
    STORAGE_SECRET_ACCESS_KEY: secretAccessKey,
  } = env
  if (!dataApi || !endpoint || !region || !accessKeyId || !secretAccessKey)
    return reply(503, { error: 'storage_not_configured' })

  const authorization = request.headers.get('authorization')
  if (!authorization?.startsWith('Bearer ')) return reply(401, { error: 'unauthorized' })

  const id = new URL(request.url).searchParams.get('id') ?? ''
  if (!UUID.test(id)) return reply(400, { error: 'invalid_id' })

  const row = `${dataApi}/files?id=eq.${id}`
  const headers = { authorization }
  const found = await fetch(`${row}&select=id,status,size_bytes`, { headers })
  if (found.status === 401 || found.status === 403) return reply(401, { error: 'unauthorized' })
  if (!found.ok) return reply(502, { error: 'database_unavailable' })
  const [file] = (await found.json()) as { status: string; size_bytes: number }[]
  if (!file) return reply(404, { error: 'not_found' })

  const storage = new AwsClient({ accessKeyId, secretAccessKey, region, service: 's3', retries: 2 })
  const object = `${endpoint.replace(/\/$/, '')}/${BUCKET}/${id.toLowerCase()}`
  const temporaryUrl = async (method: 'GET' | 'PUT', expires: number) => {
    const signed = await storage.sign(`${object}?X-Amz-Expires=${expires}`, {
      method,
      aws: { signQuery: true },
    })
    return reply(200, { url: signed.url, size: file.size_bytes })
  }

  switch (request.method) {
    case 'GET':
      return temporaryUrl('GET', DOWNLOAD_EXPIRES)
    case 'POST':
      // Um arquivo pronto não pode ser trocado por outro.
      if (file.status !== 'pending') return reply(409, { error: 'already_uploaded' })
      return temporaryUrl('PUT', UPLOAD_EXPIRES)
    case 'DELETE': {
      // O objeto vai primeiro: se algo falhar, o registro continua e dá para tentar de novo.
      const removed = await storage.fetch(object, { method: 'DELETE' })
      if (!removed.ok && removed.status !== 404) return reply(502, { error: 'storage_unavailable' })
      const cleared = await fetch(row, { method: 'DELETE', headers })
      if (!cleared.ok) return reply(502, { error: 'database_unavailable' })
      return new Response(null, { status: 204 })
    }
    default:
      return reply(405, { error: 'method_not_allowed' })
  }
}
