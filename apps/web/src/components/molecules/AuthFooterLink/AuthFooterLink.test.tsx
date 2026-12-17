import { render, screen } from '@testing-library/react'
import type { ReactElement } from 'react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { AuthFooterLink } from './AuthFooterLink'

function renderWithRouter(ui: ReactElement) {
  return render(<MemoryRouter>{ui}</MemoryRouter>)
}

describe('AuthFooterLink', () => {
  it('renders the prompt text and the link, stacked by default', () => {
    const { container } = renderWithRouter(
      <AuthFooterLink text="Ainda não tem conta?" linkLabel="Crie seu cadastro!" to="/cadastro" />,
    )
    expect(screen.getByText('Ainda não tem conta?')).toHaveClass('text-base')
    const link = screen.getByRole('link', { name: 'Crie seu cadastro!' })
    expect(link).toHaveAttribute('href', '/cadastro')
    expect(link.querySelector('svg')).toBeNull()
    expect(container.firstElementChild).toHaveAttribute('data-layout', 'stacked')
    expect(container.firstElementChild).toHaveClass('items-center')
  })

  it('renders the inline layout', () => {
    const { container } = renderWithRouter(
      <AuthFooterLink text="Já tem conta?" linkLabel="Faça seu login!" to="/" layout="inline" />,
    )
    expect(container.firstElementChild).toHaveAttribute('data-layout', 'inline')
    expect(container.firstElementChild).toHaveClass('items-start', 'md:flex-row')
    expect(screen.getByText('Já tem conta?')).toHaveClass('text-lg/normal')
    expect(screen.getByRole('link', { name: 'Faça seu login!' })).toHaveAttribute('href', '/')
  })

  it('renders the requested icon inside the link', () => {
    renderWithRouter(
      <AuthFooterLink text="Já tem conta?" linkLabel="Faça seu login!" to="/" icon="login" />,
    )
    const link = screen.getByRole('link')
    expect(link.querySelector('svg')).toHaveAttribute('data-icon', 'login')
  })
})
