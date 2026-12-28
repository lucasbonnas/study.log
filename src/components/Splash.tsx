import { Logo } from './Logo'

export function Splash({ text }: { text: string }) {
  return (
    <div className="splash" role="status">
      <Logo />
      <p className="muted">{text}</p>
    </div>
  )
}
