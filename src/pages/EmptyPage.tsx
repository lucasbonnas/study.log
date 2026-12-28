export function EmptyPage({ title, text }: { title: string; text: string }) {
  return (
    <>
      <h1>{title}</h1>
      <p className="muted">{text}</p>
    </>
  )
}
