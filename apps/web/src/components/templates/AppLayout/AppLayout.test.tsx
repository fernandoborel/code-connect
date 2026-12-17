import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { AppLayout } from './AppLayout'

describe('AppLayout', () => {
  it('renders the menu and the content inside main', () => {
    render(
      <MemoryRouter>
        <AppLayout authenticated={false} onLogout={() => {}} activeItem="feed">
          <p>conteúdo</p>
        </AppLayout>
      </MemoryRouter>,
    )
    expect(screen.getByRole('main')).toHaveTextContent('conteúdo')
    expect(screen.getByRole('navigation', { name: 'Menu principal' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Feed' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Login' })).toBeInTheDocument()
  })

  it('passes the session to the menu', async () => {
    const onLogout = vi.fn()
    render(
      <MemoryRouter>
        <AppLayout authenticated onLogout={onLogout}>
          <p>conteúdo</p>
        </AppLayout>
      </MemoryRouter>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Sair' }))
    expect(onLogout).toHaveBeenCalledOnce()
  })
})
