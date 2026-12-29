import { useEffect, useState } from 'react'
import { NoteDialog } from '../dialogs/NoteDialog'
import { SearchDialog } from '../dialogs/SearchDialog'
import type { Note } from '../domain/types'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** A busca geral, em qualquer tela, com Cmd+K ou Ctrl+K. */
export function GlobalSearch({ open, onOpenChange }: Props) {
  const [note, setNote] = useState<Note | null>(null)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') return
      event.preventDefault()
      // Com outra janela aberta, a busca apareceria por cima de algo ainda não salvo.
      if (!document.querySelector('dialog[open]')) onOpenChange(true)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onOpenChange])

  return (
    <>
      {open && (
        <SearchDialog
          onOpenNote={(found) => {
            onOpenChange(false)
            setNote(found)
          }}
          onClose={() => onOpenChange(false)}
        />
      )}
      {note && <NoteDialog key={note.id} note={note} onClose={() => setNote(null)} />}
    </>
  )
}
