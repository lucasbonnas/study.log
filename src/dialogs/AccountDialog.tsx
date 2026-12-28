import { Dialog } from '../components/Dialog'
import { Icon } from '../components/Icon'

interface Props {
  userName: string
  onSignOut: () => void
  onClose: () => void
}

/** No celular, a conta fica aqui, para ninguém sair com um toque sem querer. */
export function AccountDialog({ userName, onSignOut, onClose }: Props) {
  return (
    <Dialog title={userName} onClose={onClose}>
      <button onClick={onSignOut}>
        <Icon name="sign-out" />
        Sair da conta
      </button>
    </Dialog>
  )
}
