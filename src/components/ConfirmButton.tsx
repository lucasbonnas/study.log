import { useEffect, useState } from 'react'
import { Icon } from './Icon'

const DISARM_AFTER = 4000

interface Props {
  /** Diz o que será excluído, quando há mais de um botão igual na tela. */
  label?: string
  onConfirm: () => void
}

/** Uma lixeira que só exclui no segundo toque. Sair do botão ou esperar desarma. */
export function ConfirmButton({ label, onConfirm }: Props) {
  const [confirming, setConfirming] = useState(false)
  const text = confirming ? 'Confirmar exclusão' : 'Excluir'

  // O Safari não dá foco a um botão tocado, então só o `onBlur` não bastaria.
  useEffect(() => {
    if (!confirming) return
    const timeout = setTimeout(() => setConfirming(false), DISARM_AFTER)
    return () => clearTimeout(timeout)
  }, [confirming])

  return (
    <button
      type="button"
      className={confirming ? 'danger' : 'danger icon-button'}
      aria-label={label ? `${text}: ${label}` : text}
      title={text}
      onClick={() => (confirming ? onConfirm() : setConfirming(true))}
      onBlur={() => setConfirming(false)}
    >
      {confirming ? text : <Icon name="trash" />}
    </button>
  )
}
