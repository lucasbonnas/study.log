import { useState } from 'react'
import { HIGHLIGHT_COLORS, type HighlightColor } from '../domain/types'
import { parseZoom, type Zoom } from './zoom'

const KEY = 'studylog-reader'

interface Prefs {
  zoom: Zoom
  dark: boolean
  color: HighlightColor
}

function read(): Prefs {
  let saved: Record<string, unknown> = {}
  try {
    saved = (JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}) as Record<string, unknown>
  } catch {
    // Sem acesso ao armazenamento, valem os valores iniciais.
  }
  return {
    zoom: parseZoom(saved.zoom ? String(saved.zoom) : null),
    dark: saved.dark === true,
    color: HIGHLIGHT_COLORS.find((color) => color === saved.color) ?? 'yellow',
  }
}

/** As preferências de leitura ficam no aparelho: a tela do celular pede outro zoom. */
export function useReaderPrefs() {
  const [prefs, setPrefs] = useState(read)
  function change(changes: Partial<Prefs>) {
    const next = { ...prefs, ...changes }
    setPrefs(next)
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      // Vale só até fechar o leitor.
    }
  }
  return { ...prefs, change }
}
