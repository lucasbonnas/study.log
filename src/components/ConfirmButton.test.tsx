import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { ConfirmButton } from './ConfirmButton'

afterEach(() => void vi.useRealTimers())

it('desarma sozinho, sem depender do foco', () => {
  vi.useFakeTimers()
  const onConfirm = vi.fn()
  render(<ConfirmButton onConfirm={onConfirm} />)
  fireEvent.click(screen.getByRole('button', { name: 'Excluir' }))
  act(() => void vi.advanceTimersByTime(5000))
  fireEvent.click(screen.getByRole('button', { name: 'Excluir' }))
  expect(onConfirm).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar exclusão' }))
  expect(onConfirm).toHaveBeenCalledOnce()
})
