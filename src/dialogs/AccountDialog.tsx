import { Dialog } from '../components/Dialog'
import { Icon } from '../components/Icon'
import { saveFile } from '../components/saveFile'
import { useStudy } from '../data/StudyContext'
import { backupJson, backupName, backupNotes } from '../domain/backup'
import { toDay } from '../domain/dates'

interface Props {
  userName: string
  onSignOut: () => void
  onClose: () => void
}

/** A cópia dos dados e a saída da conta, longe de um toque sem querer. */
export function AccountDialog({ userName, onSignOut, onClose }: Props) {
  const { data } = useStudy()

  function download(extension: 'json' | 'md') {
    const now = new Date()
    const [text, type] =
      extension === 'json'
        ? [backupJson(data, now), 'application/json']
        : [backupNotes(data), 'text/markdown']
    saveFile(new Blob([text], { type }), backupName(toDay(now), extension))
  }

  return (
    <Dialog title={userName} onClose={onClose}>
      <section className="form">
        <div>
          <h3>Cópia dos seus dados</h3>
          <p className="muted">
            As notas saem em Markdown, para ler em qualquer editor. A cópia completa inclui também
            trilhas, sessões e livros. Os PDFs ficam de fora: baixe cada um na Biblioteca.
          </p>
        </div>
        <div className="row start">
          <button onClick={() => download('md')} disabled={!data.notes.length}>
            <Icon name="download" />
            Baixar notas
          </button>
          <button onClick={() => download('json')}>
            <Icon name="download" />
            Baixar cópia completa
          </button>
        </div>
      </section>
      <button className="quiet" onClick={onSignOut}>
        <Icon name="sign-out" />
        Sair da conta
      </button>
    </Dialog>
  )
}
