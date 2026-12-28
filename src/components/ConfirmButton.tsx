import { useState } from 'react'

interface Props {
  /** Diz o que será excluído, quando há mais de um botão igual na tela. */
  label?: string
  onConfirm: () => void
}

/** Só exclui no segundo toque. Sair do botão desarma. */
export function ConfirmButton({ label, onConfirm }: Props) {
  const [confirming, setConfirming] = useState(false)
  const text = confirming ? 'Confirmar exclusão' : 'Excluir'
  return (
    <button
      type="button"
      className="danger"
      aria-label={label && `${text}: ${label}`}
      onClick={() => (confirming ? onConfirm() : setConfirming(true))}
      onBlur={() => setConfirming(false)}
    >
      {text}
    </button>
  )
}
