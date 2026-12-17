import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { ActionCounter } from './ActionCounter'

function LoginProbe() {
  const location = useLocation()
  return <p>login {JSON.stringify(location.state)}</p>
}

describe('ActionCounter', () => {
  it('renders a button with the icon, the count and an accessible name', async () => {
    const onClick = vi.fn()
    const { container } = render(<ActionCounter icon="share" label="Compartilhar" count={3} onClick={onClick} />)
    const button = screen.getByRole('button', { name: 'Compartilhar: 3' })
    expect(button).toHaveTextContent('3')
    expect(button).toHaveClass('text-input')
    expect(container.querySelector('[data-icon="share"]')).not.toBeNull()
    await userEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('omits the count when not given', () => {
    render(<ActionCounter icon="share" label="Compartilhar" />)
    expect(screen.getByRole('button', { name: 'Compartilhar' })).toHaveTextContent('')
  })

  it('exposes the pressed state and highlights it', () => {
    render(<ActionCounter icon="code" label="Curtir" count={12} pressed />)
    const button = screen.getByRole('button', { name: 'Curtir: 12' })
    expect(button).toHaveAttribute('aria-pressed', 'true')
    expect(button).toHaveClass('text-primary')
  })

  it('renders a link with router state when "to" is given', async () => {
    render(
      <MemoryRouter>
        <Routes>
          <Route
            path="/"
            element={<ActionCounter icon="code" label="Entre para curtir" count={1} to="/login" state={{ from: '/' }} />}
          />
          <Route path="/login" element={<LoginProbe />} />
        </Routes>
      </MemoryRouter>,
    )
    const link = screen.getByRole('link', { name: 'Entre para curtir: 1' })
    expect(link).toHaveAttribute('href', '/login')
    await userEvent.click(link)
    expect(screen.getByText('login {"from":"/"}')).toBeInTheDocument()
  })
})
