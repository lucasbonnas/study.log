import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { LoginPage } from './LoginPage'

const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })

function setup() {
  const auth = {
    signIn: { email: vi.fn().mockResolvedValue({ data: {} }) },
    signUp: { email: vi.fn().mockResolvedValue({ data: {} }) },
  }
  render(<LoginPage auth={auth} />)
  return auth
}

it('entra com e-mail e senha', async () => {
  const auth = setup()
  fill('E-mail', 'ana@example.com')
  fill('Senha', 'senha-de-teste')
  fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))
  await vi.waitFor(() =>
    expect(auth.signIn.email).toHaveBeenCalledWith({
      email: 'ana@example.com',
      password: 'senha-de-teste',
    }),
  )
})

it('explica o erro em português, lançado ou devolvido', async () => {
  const auth = setup()
  fill('E-mail', 'ana@example.com')
  fill('Senha', 'senha-errada')
  auth.signIn.email.mockRejectedValueOnce({ code: 'invalid_credentials' })
  fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))
  expect(await screen.findByText('E-mail ou senha incorretos.')).toBeInTheDocument()
  auth.signIn.email.mockResolvedValueOnce({ error: { code: 'signup_disabled' } })
  fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))
  expect(await screen.findByText('A criação de contas está desativada.')).toBeInTheDocument()
})

it('cria conta com nome', async () => {
  const auth = setup()
  fireEvent.click(screen.getByRole('button', { name: 'Criar uma conta' }))
  fill('Nome', 'Ana')
  fill('E-mail', 'ana@example.com')
  fill('Senha', 'senha-de-teste')
  fireEvent.click(screen.getByRole('button', { name: 'Criar conta' }))
  await vi.waitFor(() => expect(auth.signUp.email).toHaveBeenCalledOnce())
})
