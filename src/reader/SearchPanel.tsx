import { useEffect, useState } from 'react'
import type { PdfDocument } from './pdf'
import { MAX_MATCHES, searchPdf, type Match } from './search'

interface Props {
  document: PdfDocument
  query: string
  onQuery: (query: string) => void
  onGo: (page: number) => void
}

interface Result {
  query: string
  matches: Match[]
  done: boolean
}

const summary = (matches: Match[]) => {
  if (!matches.length)
    return 'Nada encontrado. PDFs escaneados como imagem não têm texto para buscar.'
  if (matches.length === 1) return '1 página com esse texto'
  if (matches.length === MAX_MATCHES) return `As primeiras ${MAX_MATCHES} páginas com esse texto`
  return `${matches.length} páginas com esse texto`
}

export function SearchPanel({ document, query, onQuery, onGo }: Props) {
  const [result, setResult] = useState<Result | null>(null)
  const wanted = query.trim()

  useEffect(() => {
    if (wanted.length < 2) return
    let current = true
    const timeout = setTimeout(() => {
      const show = (matches: Match[], done: boolean) => {
        if (current) setResult({ query: wanted, matches, done })
      }
      searchPdf(
        document,
        wanted,
        () => current,
        (matches) => show(matches, false),
      )
        .then((matches) => matches && show(matches, true))
        .catch(() => show([], true))
    }, 300)
    return () => {
      current = false
      clearTimeout(timeout)
    }
  }, [document, wanted])

  const found = result?.query === wanted ? result : null
  return (
    <>
      <input
        type="search"
        autoFocus
        aria-label="Buscar no PDF"
        placeholder="Buscar no PDF"
        value={query}
        onChange={(event) => onQuery(event.target.value)}
      />
      {wanted.length > 1 && (
        <p className="muted" role="status">
          {found?.done ? summary(found.matches) : 'Buscando…'}
        </p>
      )}
      <ul className="list">
        {found?.matches.map((match) => (
          <li key={match.page}>
            <button className="list-button" onClick={() => onGo(match.page)}>
              {match.before}
              <mark>{match.found}</mark>
              {match.after}
              <small>Página {match.page}</small>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
