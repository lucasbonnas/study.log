import { useEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router'

/** Página nova começa no topo. Ao voltar, o navegador devolve a posição de antes. */
export function ScrollToTop() {
  const { pathname } = useLocation()
  const type = useNavigationType()
  useEffect(() => {
    if (type === 'PUSH') window.scrollTo(0, 0)
  }, [pathname, type])
  return null
}
