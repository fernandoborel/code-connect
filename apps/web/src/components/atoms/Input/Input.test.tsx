import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Input } from './Input'

describe('Input', () => {
  it('renders with a placeholder and is valid by default', () => {
    render(<Input placeholder="usuario123" />)
    expect(screen.getByPlaceholderText('usuario123')).not.toHaveAttribute('aria-invalid')
  })

  it('marks itself as invalid', () => {
    render(<Input invalid aria-label="email" />)
    const input = screen.getByLabelText('email')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveClass('ring-danger')
  })

  it('forwards native props', () => {
    render(<Input type="password" aria-label="senha" />)
    expect(screen.getByLabelText('senha')).toHaveAttribute('type', 'password')
  })

  it('calls onChange while typing', async () => {
    const onChange = vi.fn()
    render(<Input aria-label="email" onChange={onChange} />)
    await userEvent.type(screen.getByLabelText('email'), 'abc')
    expect(onChange).toHaveBeenCalledTimes(3)
    expect(screen.getByLabelText('email')).toHaveValue('abc')
  })
})
