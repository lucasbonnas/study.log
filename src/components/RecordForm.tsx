import { useState, type FormEvent, type ReactNode } from 'react'
import { ConfirmButton } from './ConfirmButton'

export type Values = Record<string, string>

interface Props {
  children: ReactNode
  submitLabel?: string
  /** Devolve uma mensagem quando algo precisa ser corrigido. */
  onSubmit: (values: Values) => Promise<string | void> | string | void
  onDelete?: () => void
}

export function RecordForm({ children, submitLabel = 'Salvar', onSubmit, onDelete }: Props) {
  const [problem, setProblem] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const entries = [...new FormData(event.currentTarget)].map(([key, value]) => [
      key,
      // Espaços nas pontas de uma senha fazem parte dela.
      key === 'password' ? String(value) : String(value).trim(),
    ])
    setBusy(true)
    setProblem((await onSubmit(Object.fromEntries(entries) as Values)) ?? null)
    setBusy(false)
  }

  return (
    <form className="form" onSubmit={submit}>
      {children}
      {problem && <p role="alert">{problem}</p>}
      <div className="row">
        <button className="primary" disabled={busy}>
          {submitLabel}
        </button>
        {onDelete && <ConfirmButton onConfirm={onDelete} />}
      </div>
    </form>
  )
}
