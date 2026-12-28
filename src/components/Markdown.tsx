import { lazy, Suspense } from 'react'

const MarkdownContent = lazy(() => import('./MarkdownContent'))

/** Só baixa o formatador quando a primeira nota é aberta. Até lá, mostra o texto puro. */
export const Markdown = ({ text }: { text: string }) => (
  <Suspense fallback={<div className="plain">{text}</div>}>
    <MarkdownContent text={text} />
  </Suspense>
)
