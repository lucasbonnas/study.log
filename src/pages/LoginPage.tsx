import { useState } from 'react'
import { Logo } from '../components/Logo'
import { RecordForm, type Values } from '../components/RecordForm'

export interface AuthActions {
  signIn: { email: (input: { email: string; password: string }) => Promise<unknown> }
  emailOtp: {
    sendVerificationOtp: (input: { email: string; type: 'forget-password' }) => Promise<unknown>
    resetPassword: (input: { email: string; otp: string; password: string }) => Promise<unknown>
  }
}

const MESSAGES: Record<string, string> = {
  invalid_credentials: 'E-mail ou senha incorretos.',
  weak_password: 'Essa senha é fraca. Use pelo menos 8 caracteres.',
  password_too_short: 'Use pelo menos 8 caracteres.',
  invalid_otp: 'Código incorreto. Confira o e-mail e tente de novo.',
  otp_expired: 'O código expirou. Peça outro.',
  over_request_rate_limit: 'Muitas tentativas. Espere um pouco e tente de novo.',
  over_email_send_rate_limit: 'Muitos e-mails enviados. Espere um pouco e tente de novo.',
}

/** Espera a chamada e devolve a mensagem de erro, se houver. */
async function problemOf(call: Promise<unknown>): Promise<string | undefined> {
  try {
    const result = await call
    // Algumas versões do SDK devolvem o erro em vez de lançar.
    if (result && typeof result === 'object' && 'error' in result && result.error)
      throw result.error
  } catch (error) {
    const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : ''
    return MESSAGES[code.toLowerCase()] ?? 'Não deu certo. Confira a conexão e tente de novo.'
  }
}

type Step = 'sign-in' | 'request-code' | 'new-password'

export function LoginPage({ auth }: { auth: AuthActions }) {
  const [step, setStep] = useState<Step>('sign-in')
  const [email, setEmail] = useState('')
  const [done, setDone] = useState(false)

  const go = (next: Step) => {
    setDone(false)
    setStep(next)
  }

  const emailField = (
    <label>
      E-mail
      <input name="email" type="email" autoComplete="email" required defaultValue={email} />
    </label>
  )

  async function signIn({ email, password }: Values) {
    return problemOf(auth.signIn.email({ email: email!, password: password! }))
  }

  async function requestCode({ email }: Values) {
    const problem = await problemOf(
      auth.emailOtp.sendVerificationOtp({ email: email!, type: 'forget-password' }),
    )
    if (problem) return problem
    setEmail(email!)
    go('new-password')
  }

  async function resetPassword({ code, password }: Values) {
    const problem = await problemOf(
      auth.emailOtp.resetPassword({ email, otp: code!, password: password! }),
    )
    if (problem) return problem
    setStep('sign-in')
    setDone(true)
  }

  return (
    <main className="login">
      <Logo />
      <h1>study.log</h1>
      {step === 'sign-in' && (
        <>
          <p className="muted">
            {done ? 'Senha trocada. Entre com a nova.' : 'Entre para continuar estudando.'}
          </p>
          <RecordForm key="sign-in" submitLabel="Entrar" onSubmit={signIn}>
            {emailField}
            <label>
              Senha
              <input name="password" type="password" autoComplete="current-password" required />
            </label>
          </RecordForm>
          <button className="quiet" onClick={() => go('request-code')}>
            Esqueci a senha
          </button>
        </>
      )}
      {step === 'request-code' && (
        <>
          <p className="muted">Enviaremos um código para o seu e-mail.</p>
          <RecordForm key="request-code" submitLabel="Enviar código" onSubmit={requestCode}>
            {emailField}
          </RecordForm>
        </>
      )}
      {step === 'new-password' && (
        <>
          <p className="muted">
            Se {email} tiver uma conta, o código chega em instantes. Olhe também o spam.
          </p>
          <RecordForm key="new-password" submitLabel="Trocar senha" onSubmit={resetPassword}>
            <label>
              Código
              <input name="code" inputMode="numeric" autoComplete="one-time-code" required />
            </label>
            <label>
              Nova senha
              <input
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
              />
            </label>
          </RecordForm>
        </>
      )}
      {step !== 'sign-in' && (
        <button className="quiet" onClick={() => go('sign-in')}>
          Voltar para o login
        </button>
      )}
    </main>
  )
}
