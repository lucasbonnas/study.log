import { useEffect, useState } from 'react'

const KEY = 'studylog-theater'

function read(): boolean {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

/** Modo teatro do vídeo, com o botão ou a tecla T. A escolha vale para as próximas aulas. */
export function useTheater(enabled: boolean) {
  const [theater, setTheater] = useState(read)

  function toggle() {
    setTheater(!theater)
    try {
      localStorage.setItem(KEY, theater ? '0' : '1')
    } catch {
      // Vale só até sair da aula.
    }
  }

  useEffect(() => {
    if (!enabled) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 't' || event.metaKey || event.ctrlKey || event.altKey) return
      const writing =
        event.target instanceof Element && event.target.closest('input, textarea, select, dialog')
      if (!writing) toggle()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  })

  return { theater: enabled && theater, toggle }
}
