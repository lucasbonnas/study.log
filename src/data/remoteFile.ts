/** Cada pedido traz no mínimo este tanto. */
const PART = 128 * 1024
/** Partes por pedido ao completar o arquivo em segundo plano. */
const PARTS_AHEAD = 16
/** O segundo plano espera a leitura ficar parada por este tempo, em milissegundos. */
const QUIET = 500
const RETRY = 5000

/** Arquivo na nuvem que dá para ler aos pedaços, sem esperar o download inteiro. */
export interface RemoteFile {
  size: number
  read(begin: number, end: number): Promise<Uint8Array>
}

interface Options {
  size: number
  /** Dá um endereço temporário novo. */
  getUrl: () => Promise<string>
  /** Recebe o arquivo quando todas as partes chegaram. */
  onComplete: (bytes: Uint8Array<ArrayBuffer>) => void
  signal: AbortSignal
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Traz primeiro as partes pedidas e completa o resto quando a leitura está parada.
 * Cada parte é baixada uma vez só.
 */
export function remoteFile({ size, getUrl, onComplete, signal }: Options): RemoteFile {
  const bytes = new Uint8Array(size)
  const parts = new Array<Promise<void> | undefined>(Math.ceil(size / PART)).fill(undefined)
  let url: Promise<string> | undefined
  let reading = 0
  let lastRead = Date.now()

  async function request(begin: number, end: number) {
    url ??= getUrl()
    const used = url
    try {
      const response = await fetch(await used, {
        headers: { Range: `bytes=${begin}-${end - 1}` },
        signal,
      })
      if (!response.ok) throw new Error('Arquivo indisponível')
      const received = new Uint8Array(await response.arrayBuffer())
      if (received.length !== end - begin) throw new Error('Parte incompleta')
      bytes.set(received, begin)
    } catch (error) {
      // O endereço pode ter vencido: a próxima tentativa usa outro.
      if (url === used) url = undefined
      throw error
    }
  }

  /** Baixa de `first` até antes de `last` em um pedido só. */
  function load(first: number, last: number) {
    const begin = first * PART
    const end = Math.min(size, last * PART)
    const loading = request(begin, end)
      .catch((error: unknown) => {
        if (signal.aborted) throw error
        return request(begin, end)
      })
      .catch((error: unknown) => {
        parts.fill(undefined, first, last)
        throw error
      })
    parts.fill(loading, first, last)
    return loading
  }

  /** Fim da sequência de partes que faltam a partir de `first`. */
  function endOfGap(first: number, limit: number) {
    let last = first
    while (last < limit && !parts[last]) last++
    return last
  }

  async function complete() {
    while (!signal.aborted) {
      if (reading || Date.now() - lastRead < QUIET) {
        await wait(QUIET / 2)
        continue
      }
      try {
        const first = parts.indexOf(undefined)
        if (first < 0) {
          await Promise.all(parts)
          return onComplete(bytes)
        }
        await load(first, endOfGap(first, Math.min(parts.length, first + PARTS_AHEAD)))
      } catch {
        await wait(RETRY)
      }
    }
  }
  void complete()
  // O índice do PDF fica no fim: já vem junto com o começo.
  load(0, 1).catch(() => {})
  if (parts.length > 1) load(parts.length - 1, parts.length).catch(() => {})

  return {
    size,
    async read(begin, end) {
      const first = Math.floor(begin / PART)
      const last = Math.ceil(end / PART)
      reading++
      try {
        for (let part = first; part < last; part++)
          if (!parts[part]) load(part, endOfGap(part, last)).catch(() => {})
        await Promise.all(parts.slice(first, last))
        return bytes.slice(begin, end)
      } finally {
        reading--
        lastRead = Date.now()
      }
    },
  }
}
