import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { BackgroundSymbol } from './BackgroundSymbol'

describe('BackgroundSymbol', () => {
  it('renders a decorative element hidden from assistive tech', () => {
    const { container } = render(<BackgroundSymbol className="absolute left-0 top-0" />)
    const symbol = container.firstElementChild
    expect(symbol).toHaveAttribute('aria-hidden', 'true')
    expect(symbol).toHaveClass('opacity-30', 'absolute', 'left-0', 'top-0')
    const layers = symbol?.querySelectorAll('img') ?? []
    expect([...layers].map((layer) => layer.getAttribute('src'))).toEqual([
      '/symbol/symbol-1.svg',
      '/symbol/symbol-2.svg',
    ])
  })
})
