import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { LoginPage } from './LoginPage'

const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

function setup() {
  const ok = () => vi.fn().mockResolvedValue({ data: {} })
  const auth = {
    signIn: { email: ok() },
    emailOtp: { sendVerificationOtp: ok(), resetPassword: ok() },
  }
  render(<LoginPage auth={auth} />)
  return auth
}

it('entra com e-mail e senha, sem mexer nos espaços da senha', async () => {
  const auth = setup()
  fill('E-mail', 'ana@example.com')
  fill('Senha', ' senha de teste ')
  click('Entrar')
  await vi.waitFor(() =>
    expect(auth.signIn.email).toHaveBeenCalledWith({
      email: 'ana@example.com',
      password: ' senha de teste ',
    }),
  )
})

it('explica o erro em português, lançado ou devolvido', async () => {
  const auth = setup()
  fill('E-mail', 'ana@example.com')
  fill('Senha', 'senha-errada')
  auth.signIn.email.mockRejectedValueOnce({ code: 'invalid_credentials' })
  click('Entrar')
  expect(await screen.findByText('E-mail ou senha incorretos.')).toBeInTheDocument()
  auth.signIn.email.mockResolvedValueOnce({ error: { code: 'over_request_rate_limit' } })
  click('Entrar')
  expect(await screen.findByText(/Muitas tentativas/)).toBeInTheDocument()
})

it('troca a senha com o código do e-mail', async () => {
  const auth = setup()
  click('Esqueci a senha')
  fill('E-mail', 'ana@example.com')
  click('Enviar código')
  await screen.findByLabelText('Código')
  fill('Código', '123456')
  fill('Nova senha', 'nova-senha')
  auth.emailOtp.resetPassword.mockRejectedValueOnce({ code: 'INVALID_OTP' })
  click('Trocar senha')
  expect(await screen.findByText(/Código incorreto/)).toBeInTheDocument()
  click('Trocar senha')
  expect(await screen.findByText('Senha trocada. Entre com a nova.')).toBeInTheDocument()
  expect(auth.emailOtp.resetPassword).toHaveBeenLastCalledWith({
    email: 'ana@example.com',
    otp: '123456',
    password: 'nova-senha',
  })
})
