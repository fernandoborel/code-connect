import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { FormField } from './FormField'

describe('FormField', () => {
  it('associates the label with the input', () => {
    render(<FormField label="Email ou usuário" placeholder="usuario123" />)
    const input = screen.getByLabelText('Email ou usuário')
    expect(input).toHaveAttribute('placeholder', 'usuario123')
    expect(input).not.toHaveAttribute('aria-invalid')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('uses the provided id', () => {
    render(<FormField id="email" label="Email" />)
    expect(screen.getByLabelText('Email')).toHaveAttribute('id', 'email')
  })

  it('shows the error message linked to the input', () => {
    render(<FormField id="senha" label="Senha" error="Informe a senha" />)
    const input = screen.getByLabelText('Senha')
    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('Informe a senha')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAttribute('aria-describedby', alert.id)
  })

  it('forwards typing to onChange', async () => {
    const onChange = vi.fn()
    render(<FormField label="Senha" type="password" onChange={onChange} />)
    await userEvent.type(screen.getByLabelText('Senha'), '123')
    expect(onChange).toHaveBeenCalledTimes(3)
  })
})
