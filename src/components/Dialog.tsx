import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Icon } from './Icon'
import { useDragToClose } from './useDragToClose'

interface Props {
  title: string
  onClose: () => void
  children: ReactNode
}

export function Dialog({ title, onClose, children }: Props) {
  const { dialog: ref, handlers } = useDragToClose(onClose)
  const titleId = useId()
  const pressedOutside = useRef(false)

  useEffect(() => {
    const dialog = ref.current!
    if (!dialog.open) dialog.showModal()
    return () => dialog.close()
  }, [ref])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        // Desistir de escolher um arquivo também dispara "cancel", no campo dele.
        if (event.target !== event.currentTarget) return
        event.preventDefault()
        onClose()
      }}
      // Selecionar um texto e soltar o mouse fora da janela conta como clique, mas não é para fechar.
      onPointerDown={(event) => {
        pressedOutside.current = event.target === event.currentTarget
      }}
      onClick={(event) => {
        if (pressedOutside.current && event.target === event.currentTarget) onClose()
      }}
    >
      <div className="dialog-body">
        <header className="row" {...handlers}>
          <h2 id={titleId}>{title}</h2>
          <button
            type="button"
            className="icon-button"
            aria-label="Fechar"
            title="Fechar"
            onClick={onClose}
          >
            <Icon name="close" />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
