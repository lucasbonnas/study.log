import { useRef, type PointerEvent } from 'react'

/** Distância, em pixels, a partir da qual soltar fecha a janela. */
const CLOSE_AFTER = 90

/** No celular, a janela sobe do rodapé e fecha ao ser arrastada para baixo pelo cabeçalho. */
export function useDragToClose(onClose: () => void) {
  const dialog = useRef<HTMLDialogElement>(null)
  const start = useRef<number | null>(null)

  const move = (distance: number) => {
    dialog.current!.style.transform = distance > 0 ? `translateY(${distance}px)` : ''
  }

  function release(event: PointerEvent) {
    if (start.current === null) return
    const distance = event.clientY - start.current
    start.current = null
    if (event.type !== 'pointerup' || distance < CLOSE_AFTER) return move(0)
    onClose()
    // Se a janela não pôde fechar, volta para o lugar.
    setTimeout(() => dialog.current && move(0), 300)
  }

  const handlers = {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      const onButton = (event.target as Element).closest('button')
      if (onButton || !window.matchMedia('(max-width: 700px)').matches) return
      start.current = event.clientY
      event.currentTarget.setPointerCapture(event.pointerId)
    },
    onPointerMove(event: PointerEvent) {
      if (start.current !== null) move(event.clientY - start.current)
    },
    onPointerUp: release,
    onPointerCancel: release,
  }

  return { dialog, handlers }
}
