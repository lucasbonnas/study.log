import { useEffect } from 'react'

/** Nome da página na aba e no histórico do navegador. */
export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = title === 'study.log' ? title : `${title} | study.log`
  }, [title])
}
