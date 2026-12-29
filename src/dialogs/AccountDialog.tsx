import { AccountActions } from '../components/AccountActions'
import { Dialog } from '../components/Dialog'

interface Props {
  userName: string
  onSignOut: () => void
  onClose: () => void
}

/** No celular, o que o menu da conta mostra no computador. */
export const AccountDialog = ({ userName, onSignOut, onClose }: Props) => (
  <Dialog title={userName} onClose={onClose}>
    <AccountActions onSignOut={onSignOut} onDone={onClose} />
  </Dialog>
)
