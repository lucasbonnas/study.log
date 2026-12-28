import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it } from 'vitest'
import { App } from './App'

const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )

it('mostra um cartão por tema', () => {
  open('/trilhas')
  expect(screen.getByRole('link', { name: /AI Engineering/ })).toHaveAttribute(
    'href',
    '/trilhas/ai-engineering',
  )
})

it('abre o tema com as etapas', () => {
  open('/trilhas/ai-engineering')
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('AI Engineering')
  expect(screen.getByRole('heading', { name: /1\. Intuição/ })).toBeInTheDocument()
})

it('avisa quando o tema não existe', () => {
  open('/trilhas/nada')
  expect(screen.getByRole('heading', { name: 'Tema não encontrado' })).toBeInTheDocument()
})
