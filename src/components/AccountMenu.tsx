import { useEffect, useRef, useState } from 'react'
import { AccountActions } from './AccountActions'
import { Icon } from './Icon'

interface Props {
  userName: string
  onSignOut: () => void
}

/** A conta, no pé da barra lateral. O menu abre logo acima dela. */
export function AccountMenu({ userName, onSignOut }: Props) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!root.current!.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      trigger.current?.focus()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div className="account" ref={root}>
      {open && (
        <div className="account-menu" id="account-menu">
          <AccountActions onSignOut={onSignOut} onDone={() => setOpen(false)} />
        </div>
      )}
      <button
        ref={trigger}
        aria-expanded={open}
        aria-controls={open ? 'account-menu' : undefined}
        onClick={() => setOpen(!open)}
      >
        <span className="avatar" aria-hidden="true">
          {userName.slice(0, 1).toUpperCase()}
        </span>
        <span className="account-name">
          {userName}
          <small>Backup e sair</small>
        </span>
        <Icon name="unfold" />
      </button>
    </div>
  )
}
