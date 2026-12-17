import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { MenuItem } from './MenuItem'

describe('MenuItem', () => {
  it('renders an inactive link with the icon and label', () => {
    const { container } = render(
      <MemoryRouter>
        <MenuItem icon="feed" label="Feed" to="/" />
      </MemoryRouter>,
    )
    const link = screen.getByRole('link', { name: 'Feed' })
    expect(link).toHaveAttribute('href', '/')
    expect(link).toHaveClass('text-input')
    expect(link).not.toHaveAttribute('aria-current')
    expect(container.querySelector('[data-icon="feed"]')).not.toBeNull()
  })

  it('marks the active page', () => {
    render(
      <MemoryRouter>
        <MenuItem icon="feed" label="Feed" to="/" active />
      </MemoryRouter>,
    )
    const link = screen.getByRole('link', { name: 'Feed' })
    expect(link).toHaveAttribute('aria-current', 'page')
    expect(link).toHaveClass('text-offwhite')
  })

  it('renders a button when there is no route', async () => {
    const onClick = vi.fn()
    render(<MenuItem icon="logout" label="Sair" onClick={onClick} />)
    await userEvent.click(screen.getByRole('button', { name: 'Sair' }))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('renders a non-interactive item when disabled', () => {
    render(<MenuItem icon="info" label="Sobre nós" to="/sobre" disabled />)
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getByText('Sobre nós').parentElement).toHaveAttribute('title', 'Em breve')
    expect(screen.getByText('(em breve)')).toBeInTheDocument()
  })
})
