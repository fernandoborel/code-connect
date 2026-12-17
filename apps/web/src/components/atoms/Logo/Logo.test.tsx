import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Logo } from './Logo'

describe('Logo', () => {
  it('renders an accessible image made of the three logo layers', () => {
    render(<Logo />)
    const logo = screen.getByRole('img', { name: 'Code Connect' })
    const layers = logo.querySelectorAll('img')
    expect(layers).toHaveLength(3)
    expect([...layers].map((layer) => layer.getAttribute('src'))).toEqual([
      '/logo/logo-1.svg',
      '/logo/logo-2.svg',
      '/logo/logo-3.svg',
    ])
    layers.forEach((layer) => expect(layer).toHaveAttribute('alt', ''))
  })

  it('accepts a custom label and className', () => {
    render(<Logo label="Logo" className="absolute" />)
    expect(screen.getByRole('img', { name: 'Logo' })).toHaveClass('absolute')
  })
})
