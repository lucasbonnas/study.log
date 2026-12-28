import { useState, type FormEvent } from 'react'

export interface AuthActions {
  signIn: { email: (input: { email: string; password: string }) => Promise<unknown> }
  signUp: { email: (input: { name: string; email: string; password: string }) => Promise<unknown> }
}

const MESSAGES: Record<string, string> = {
  invalid_credentials: 'E-mail ou senha incorretos.',
  user_already_exists: 'Já existe uma conta com esse e-mail. Entre com ela.',
  email_exists: 'Já existe uma conta com esse e-mail. Entre com ela.',
  weak_password: 'Essa senha é fraca. Use pelo menos 8 caracteres.',
  signup_disabled: 'A criação de contas está desativada.',
  over_request_rate_limit: 'Muitas tentativas. Espere um pouco e tente de novo.',
}

function describe(error: unknown): string {
  const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : ''
  return MESSAGES[code] ?? 'Não deu certo. Confira a conexão e tente de novo.'
}

export function LoginPage({ auth }: { auth: AuthActions }) {
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email')).trim()
    const password = String(form.get('password'))
    setBusy(true)
    setError(null)
    try {
      const result = creating
        ? await auth.signUp.email({ name: String(form.get('name')).trim(), email, password })
        : await auth.signIn.email({ email, password })
      // Algumas versões do SDK devolvem o erro em vez de lançar.
      if (result && typeof result === 'object' && 'error' in result && result.error)
        throw result.error
    } catch (cause) {
      setError(describe(cause))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="login">
      <h1>Studylog</h1>
      <p className="muted">{creating ? 'Crie sua conta.' : 'Entre para continuar estudando.'}</p>
      <form onSubmit={submit}>
        {creating && (
          <label>
            Nome
            <input name="name" autoComplete="name" required maxLength={100} />
          </label>
        )}
        <label>
          E-mail
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          Senha
          <input
            name="password"
            type="password"
            autoComplete={creating ? 'new-password' : 'current-password'}
            minLength={8}
            required
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={busy}>
          {creating ? 'Criar conta' : 'Entrar'}
        </button>
      </form>
      <button
        onClick={() => {
          setCreating(!creating)
          setError(null)
        }}
      >
        {creating ? 'Já tenho conta' : 'Criar uma conta'}
      </button>
    </main>
  )
}
