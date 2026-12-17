import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { RegisterForm } from './RegisterForm'

describe('RegisterForm', () => {
  it('renders all fields and the submit button', () => {
    render(<RegisterForm onSubmit={() => {}} />)
    expect(screen.getByLabelText('Nome')).toHaveAttribute('placeholder', 'Nome completo')
    expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email')
    expect(screen.getByLabelText('Senha')).toHaveAttribute('type', 'password')
    expect(screen.getByLabelText('Senha')).toHaveAttribute('autocomplete', 'new-password')
    expect(screen.getByRole('checkbox', { name: 'Lembrar-me' })).not.toBeChecked()
    expect(screen.getByRole('button', { name: 'Cadastrar' })).toHaveAttribute('type', 'submit')
  })

  it('shows validation errors and does not submit when empty', async () => {
    const onSubmit = vi.fn()
    render(<RegisterForm onSubmit={onSubmit} />)
    await userEvent.click(screen.getByRole('button', { name: 'Cadastrar' }))
    expect(screen.getByText('Informe seu nome.')).toBeInTheDocument()
    expect(screen.getByText('Informe seu email.')).toBeInTheDocument()
    expect(screen.getByText('Informe uma senha.')).toBeInTheDocument()
    expect(screen.getByLabelText('Nome')).toHaveAttribute('aria-invalid', 'true')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('rejects an invalid email', async () => {
    const onSubmit = vi.fn()
    render(<RegisterForm onSubmit={onSubmit} />)
    await userEvent.type(screen.getByLabelText('Nome'), 'Ana')
    await userEvent.type(screen.getByLabelText('Email'), 'ana@')
    await userEvent.type(screen.getByLabelText('Senha'), 'segredo123')
    await userEvent.click(screen.getByRole('button', { name: 'Cadastrar' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Informe um email válido.')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('rejects a password shorter than 8 characters', async () => {
    const onSubmit = vi.fn()
    render(<RegisterForm onSubmit={onSubmit} />)
    await userEvent.type(screen.getByLabelText('Nome'), 'Ana')
    await userEvent.type(screen.getByLabelText('Email'), 'ana@email.com')
    await userEvent.type(screen.getByLabelText('Senha'), 'curta')
    await userEvent.click(screen.getByRole('button', { name: 'Cadastrar' }))
    expect(screen.getByRole('alert')).toHaveTextContent('A senha deve ter no mínimo 8 caracteres.')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('submits trimmed values including remember', async () => {
    const onSubmit = vi.fn()
    render(<RegisterForm onSubmit={onSubmit} />)
    await userEvent.type(screen.getByLabelText('Nome'), '  Ana Souza ')
    await userEvent.type(screen.getByLabelText('Email'), ' ana@email.com ')
    await userEvent.type(screen.getByLabelText('Senha'), 'segredo123')
    await userEvent.click(screen.getByRole('checkbox', { name: 'Lembrar-me' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cadastrar' }))
    expect(onSubmit).toHaveBeenCalledWith({
      name: 'Ana Souza',
      email: 'ana@email.com',
      password: 'segredo123',
      remember: true,
    })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('shows server errors', () => {
    render(
      <RegisterForm
        onSubmit={() => {}}
        serverError="Algo deu errado."
        fieldErrors={{ email: 'Este email já está cadastrado.' }}
      />,
    )
    expect(screen.getByText('Algo deu errado.')).toHaveAttribute('role', 'alert')
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('Este email já está cadastrado.')).toBeInTheDocument()
  })

  it('disables the button and blocks submit while submitting', async () => {
    const onSubmit = vi.fn()
    render(<RegisterForm onSubmit={onSubmit} submitting />)
    const button = screen.getByRole('button', { name: 'Cadastrando…' })
    expect(button).toBeDisabled()
    expect(button.closest('form')).toHaveAttribute('aria-busy', 'true')
    await userEvent.type(screen.getByLabelText('Nome'), 'Ana')
    await userEvent.type(screen.getByLabelText('Email'), 'ana@email.com')
    await userEvent.type(screen.getByLabelText('Senha'), 'segredo123{Enter}')
    expect(onSubmit).not.toHaveBeenCalled()
  })
})
