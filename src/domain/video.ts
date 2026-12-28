/** Identificador de um vídeo do YouTube, ou nada quando o link é de outro lugar. */
export function youtubeId(link: string | null): string | undefined {
  if (!link || !URL.canParse(link)) return
  const { hostname, pathname, searchParams } = new URL(link)
  const host = hostname.replace(/^(www|m)\./, '')
  const id =
    host === 'youtu.be'
      ? pathname.slice(1)
      : host === 'youtube.com'
        ? (searchParams.get('v') ?? pathname.match(/^\/(?:embed|live|shorts)\/([^/]+)/)?.[1])
        : undefined
  return id && /^[\w-]{11}$/.test(id) ? id : undefined
}

/** Vídeos de Stanford usados no modelo pronto. O canal só deixa assistir no próprio YouTube. */
const ONLY_ON_YOUTUBE = new Set([
  '114i2Kz-LZA',
  'GaIeu3npx04',
  'S3bCDcJhz4s',
  '3Vaj0Oka_t4',
  '25KIyaeI_Fg',
  'nU2a2lm6vDE',
  'uoSynlTDyMs',
  'rkByitBwAQo',
  'gx4J9WvG1cY',
  'JuoVZkPBiKk',
])

/** Endereço do player para mostrar dentro do app, quando o vídeo permite. */
export function videoPlayer(link: string | null): string | undefined {
  const id = youtubeId(link)
  if (id && !ONLY_ON_YOUTUBE.has(id)) return `https://www.youtube-nocookie.com/embed/${id}`
}
