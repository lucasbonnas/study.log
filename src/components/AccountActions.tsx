import { useStudy } from '../data/StudyContext'
import { backupJson, backupName, backupNotes } from '../domain/backup'
import { toDay } from '../domain/dates'
import { Icon } from './Icon'
import { saveFile } from './saveFile'

interface Props {
  onSignOut: () => void
  /** Chamado depois de cada escolha, para fechar o menu ou a janela. */
  onDone: () => void
}

/** Backup e saída da conta, no menu da barra lateral e na janela do celular. */
export function AccountActions({ onSignOut, onDone }: Props) {
  const { data } = useStudy()

  function download(extension: 'json' | 'md') {
    const now = new Date()
    const [text, type] =
      extension === 'json'
        ? [backupJson(data, now), 'application/json']
        : [backupNotes(data), 'text/markdown']
    saveFile(new Blob([text], { type }), backupName(toDay(now), extension))
    onDone()
  }

  return (
    <div className="account-actions">
      <button onClick={() => download('md')} disabled={!data.notes.length}>
        <Icon name="notes" />
        <span>
          Baixar notas
          <small>Em Markdown, para ler em qualquer editor</small>
        </span>
      </button>
      <button onClick={() => download('json')}>
        <Icon name="download" />
        <span>
          Baixar backup completo
          <small>Trilhas, sessões, livros e notas, sem os PDFs</small>
        </span>
      </button>
      <hr />
      <button onClick={onSignOut}>
        <Icon name="sign-out" />
        Sair da conta
      </button>
    </div>
  )
}
