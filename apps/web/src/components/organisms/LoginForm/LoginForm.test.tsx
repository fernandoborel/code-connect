import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { LoginForm } from './LoginForm'

describe('LoginForm', () => {
  it('renders all fields, links and the submit button', () => {
    render(<LoginForm onSubmit={() => {}} />)
    expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email')
    expect(screen.getByLabelText('Email')).toHaveAttribute('autocomplete', 'email')
    expect(screen.getByLabelText('Senha')).toHaveAttribute('type', 'password')
    expect(screen.getByRole('checkbox', { name: 'Lembrar-me' })).not.toBeChecked()
    expect(screen.getByRole('link', { name: 'Esqueci a senha' })).toHaveAttribute(
      'href',
      '/recuperar-senha',
    )
    expect(screen.getByRole('button', { name: 'Login' })).toHaveAttribute('type', 'submit')
  })

  it('accepts a custom forgot password href', () => {
    render(<LoginForm onSubmit={() => {}} forgotPasswordHref="/senha" />)
    expect(screen.getByRole('link', { name: 'Esqueci a senha' })).toHaveAttribute('href', '/senha')
  })

  it('shows validation errors and does not submit when empty', async () => {
    const onSubmit = vi.fn()
    render(<LoginForm onSubmit={onSubmit} />)
    await userEvent.click(screen.getByRole('button', { name: 'Login' }))
    expect(screen.getByText('Informe seu email.')).toBeInTheDocument()
    expect(screen.getByText('Informe sua senha.')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('rejects an invalid email', async () => {
    const onSubmit = vi.fn()
    render(<LoginForm onSubmit={onSubmit} />)
    await userEvent.type(screen.getByLabelText('Email'), 'usuario123')
    await userEvent.type(screen.getByLabelText('Senha'), 'segredo')
    await userEvent.click(screen.getByRole('button', { name: 'Login' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Informe um email válido.')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('submits trimmed values including remember', async () => {
    const onSubmit = vi.fn()
    render(<LoginForm onSubmit={onSubmit} />)
    await userEvent.type(screen.getByLabelText('Email'), '  ana@email.com ')
    await userEvent.type(screen.getByLabelText('Senha'), 'segredo')
    await userEvent.click(screen.getByRole('checkbox', { name: 'Lembrar-me' }))
    await userEvent.click(screen.getByRole('button', { name: 'Login' }))
    expect(onSubmit).toHaveBeenCalledWith({
      email: 'ana@email.com',
      password: 'segredo',
      remember: true,
    })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('clears errors after a successful resubmit', async () => {
    const onSubmit = vi.fn()
    render(<LoginForm onSubmit={onSubmit} />)
    await userEvent.click(screen.getByRole('button', { name: 'Login' }))
    expect(screen.getAllByRole('alert')).toHaveLength(2)
    await userEvent.type(screen.getByLabelText('Email'), 'ana@email.com')
    await userEvent.type(screen.getByLabelText('Senha'), 'x')
    await userEvent.keyboard('{Enter}')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(onSubmit).toHaveBeenCalledWith({ email: 'ana@email.com', password: 'x', remember: false })
  })

  it('shows server errors', () => {
    render(
      <LoginForm
        onSubmit={() => {}}
        serverError="Email ou senha incorretos."
        fieldErrors={{ email: 'Email inválido no servidor.' }}
      />,
    )
    expect(screen.getByText('Email ou senha incorretos.')).toHaveAttribute('role', 'alert')
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('Email inválido no servidor.')).toBeInTheDocument()
  })

  it('prefers local validation errors over server field errors', async () => {
    render(<LoginForm onSubmit={() => {}} fieldErrors={{ email: 'Do servidor.' }} />)
    await userEvent.click(screen.getByRole('button', { name: 'Login' }))
    expect(screen.getByText('Informe seu email.')).toBeInTheDocument()
    expect(screen.queryByText('Do servidor.')).not.toBeInTheDocument()
  })

  it('disables the button and blocks submit while submitting', async () => {
    const onSubmit = vi.fn()
    render(<LoginForm onSubmit={onSubmit} submitting />)
    const button = screen.getByRole('button', { name: 'Entrando…' })
    expect(button).toBeDisabled()
    expect(button.closest('form')).toHaveAttribute('aria-busy', 'true')
    await userEvent.type(screen.getByLabelText('Email'), 'ana@email.com')
    await userEvent.type(screen.getByLabelText('Senha'), 'x{Enter}')
    expect(onSubmit).not.toHaveBeenCalled()
  })
})
