import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Divider } from './Divider'

describe('Divider', () => {
  it('renders a labelled separator', () => {
    render(<Divider label="ou entre com outras contas" />)
    expect(
      screen.getByRole('separator', { name: 'ou entre com outras contas' }),
    ).toBeInTheDocument()
    expect(screen.getByText('ou entre com outras contas')).toBeInTheDocument()
  })

  it('renders a plain rule without a label', () => {
    render(<Divider className="my-2" />)
    const separator = screen.getByRole('separator')
    expect(separator.tagName).toBe('HR')
    expect(separator).toHaveClass('my-2')
  })
})
