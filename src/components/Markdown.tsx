import { lazy, Suspense } from 'react'
import type { MarkdownProps } from './MarkdownContent'

const MarkdownContent = lazy(() => import('./MarkdownContent'))

/** Só baixa o formatador quando a primeira nota é aberta. Até lá, mostra o texto puro. */
export const Markdown = (props: MarkdownProps) => (
  <Suspense fallback={<div className="plain">{props.text}</div>}>
    <MarkdownContent {...props} />
  </Suspense>
)
