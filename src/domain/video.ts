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
