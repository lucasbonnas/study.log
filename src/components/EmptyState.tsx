import type { ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

interface Props {
  icon: IconName
  title: string
  children: ReactNode
}

/** Ocupa o lugar de uma lista vazia e diz o que fazer. */
export function EmptyState({ icon, title, children }: Props) {
  return (
    <div className="empty">
      <Icon name={icon} />
      <h2>{title}</h2>
      <div className="muted">{children}</div>
    </div>
  )
}
