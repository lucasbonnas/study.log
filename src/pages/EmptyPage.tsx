import { usePageTitle } from '../components/usePageTitle'

export function EmptyPage({ title, text }: { title: string; text: string }) {
  usePageTitle(title)
  return (
    <>
      <h1>{title}</h1>
      <p className="muted">{text}</p>
    </>
  )
}
