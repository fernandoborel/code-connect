import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './Button'

describe('Button', () => {
  it('renders its label with the primary variant and type button by default', () => {
    render(<Button>Login</Button>)
    const button = screen.getByRole('button', { name: 'Login' })
    expect(button).toHaveAttribute('type', 'button')
    expect(button).toHaveClass('bg-primary')
  })

  it.each([
    ['outline', 'border-primary'],
    ['ghost', 'border-input'],
    ['outline-card', 'border-card'],
  ] as const)('renders the %s variant', (variant, expectedClass) => {
    render(<Button variant={variant}>Ação</Button>)
    const button = screen.getByRole('button', { name: 'Ação' })
    expect(button).toHaveClass(expectedClass)
    expect(button).not.toHaveClass('bg-primary')
  })

  it('uses the md size by default and supports sm', () => {
    const { rerender } = render(<Button>Ok</Button>)
    expect(screen.getByRole('button')).toHaveClass('py-3', 'text-lg')
    rerender(<Button size="sm">Ok</Button>)
    expect(screen.getByRole('button')).toHaveClass('py-2', 'text-base')
    expect(screen.getByRole('button')).not.toHaveClass('text-lg')
  })

  it('renders an icon after the label', () => {
    render(<Button icon={<span data-testid="icon" />}>Login</Button>)
    expect(screen.getByRole('button').lastChild).toBe(screen.getByTestId('icon'))
  })

  it('forwards native props such as type and className', () => {
    render(
      <Button type="submit" className="mt-4">
        Enviar
      </Button>,
    )
    const button = screen.getByRole('button')
    expect(button).toHaveAttribute('type', 'submit')
    expect(button).toHaveClass('mt-4')
  })

  it('calls onClick when clicked', async () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Login</Button>)
    await userEvent.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('does not call onClick when disabled', async () => {
    const onClick = vi.fn()
    render(
      <Button onClick={onClick} disabled>
        Login
      </Button>,
    )
    await userEvent.click(screen.getByRole('button'))
    expect(onClick).not.toHaveBeenCalled()
  })
})
