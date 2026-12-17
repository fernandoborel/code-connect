import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { AppMenu } from './AppMenu'
import type { AppMenuProps } from './AppMenu'

function renderMenu(props: Partial<AppMenuProps> = {}) {
  const onLogout = vi.fn()
  render(
    <MemoryRouter>
      <AppMenu authenticated={false} onLogout={onLogout} {...props} />
    </MemoryRouter>,
  )
  return { onLogout }
}

describe('AppMenu', () => {
  it('renders the logo link, "Publicar" and the main navigation', () => {
    renderMenu({ active: 'feed' })
    expect(screen.getByRole('link', { name: 'Code Connect, ir para o feed' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'Publicar' })).toHaveAttribute('href', '/publicar')
    const nav = screen.getByRole('navigation', { name: 'Menu principal' })
    expect(within(nav).getByRole('link', { name: 'Feed' })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('link', { name: 'Perfil' })).toHaveAttribute('href', '/perfil')
    expect(within(nav).getByRole('link', { name: 'Perfil' })).not.toHaveAttribute('aria-current')
    expect(within(nav).getByRole('link', { name: 'Sobre nós' })).toHaveAttribute('href', '/sobre')
    expect(within(nav).getByRole('link', { name: 'Sobre nós' })).not.toHaveAttribute('aria-current')
  })

  it('marks "Sobre nós" as the current page', () => {
    renderMenu({ active: 'sobre' })
    const nav = screen.getByRole('navigation', { name: 'Menu principal' })
    expect(within(nav).getByRole('link', { name: 'Sobre nós' })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('link', { name: 'Feed' })).not.toHaveAttribute('aria-current')
  })

  it('shows "Login" when there is no session', () => {
    renderMenu()
    expect(screen.getByRole('link', { name: 'Login' })).toHaveAttribute('href', '/login')
    expect(screen.queryByRole('button', { name: 'Sair' })).not.toBeInTheDocument()
  })

  it('shows "Sair" with a session and logs out', async () => {
    const { onLogout } = renderMenu({ authenticated: true })
    expect(screen.queryByRole('link', { name: 'Login' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Sair' }))
    expect(onLogout).toHaveBeenCalledOnce()
  })

  it('marks "Publicar" as the current page', () => {
    renderMenu({ active: 'publicar' })
    expect(screen.getByRole('link', { name: 'Publicar' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Feed' })).not.toHaveAttribute('aria-current')
  })

  it('marks "Perfil" as the current page', () => {
    renderMenu({ active: 'perfil' })
    expect(screen.getByRole('link', { name: 'Perfil' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Feed' })).not.toHaveAttribute('aria-current')
  })
})
