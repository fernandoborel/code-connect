import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { MouseEvent } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { TextLink } from './TextLink'

describe('TextLink', () => {
  it('renders an underlined link by default', () => {
    render(<TextLink href="/recuperar-senha">Esqueci a senha</TextLink>)
    const link = screen.getByRole('link', { name: 'Esqueci a senha' })
    expect(link).toHaveAttribute('href', '/recuperar-senha')
    expect(link).toHaveClass('underline')
  })

  it('renders the primary variant with an icon after the text', () => {
    render(
      <TextLink href="/cadastro" variant="primary" icon={<span data-testid="icon" />}>
        Crie seu cadastro!
      </TextLink>,
    )
    const link = screen.getByRole('link', { name: 'Crie seu cadastro!' })
    expect(link).toHaveClass('text-primary')
    expect(link.lastChild).toBe(screen.getByTestId('icon'))
  })

  it('renders the button variant as an outlined link', () => {
    render(
      <MemoryRouter>
        <TextLink to="/publicar" variant="button">
          Publicar
        </TextLink>
      </MemoryRouter>,
    )
    const link = screen.getByRole('link', { name: 'Publicar' })
    expect(link).toHaveAttribute('href', '/publicar')
    expect(link).toHaveClass('border-primary', 'rounded-lg')
  })

  it('renders the button-ghost variant with neutral border and text', () => {
    render(
      <MemoryRouter>
        <TextLink to="/perfil/editar" variant="button-ghost">
          Editar perfil
        </TextLink>
      </MemoryRouter>,
    )
    const link = screen.getByRole('link', { name: 'Editar perfil' })
    expect(link).toHaveAttribute('href', '/perfil/editar')
    expect(link).toHaveClass('border-input', 'text-input', 'rounded-lg')
  })

  it('navigates client-side when "to" is given', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<TextLink to="/cadastro">Ir</TextLink>} />
          <Route path="/cadastro" element={<p>página de cadastro</p>} />
        </Routes>
      </MemoryRouter>,
    )
    const link = screen.getByRole('link', { name: 'Ir' })
    expect(link).toHaveAttribute('href', '/cadastro')
    expect(link).toHaveClass('underline')
    await userEvent.click(link)
    expect(screen.getByText('página de cadastro')).toBeInTheDocument()
  })

  it('calls onClick when clicked', async () => {
    const onClick = vi.fn((event: MouseEvent) => event.preventDefault())
    render(
      <TextLink href="#" onClick={onClick}>
        Link
      </TextLink>,
    )
    await userEvent.click(screen.getByRole('link'))
    expect(onClick).toHaveBeenCalledOnce()
  })
})
