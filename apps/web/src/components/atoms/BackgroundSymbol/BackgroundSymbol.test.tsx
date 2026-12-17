import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { BackgroundSymbol } from './BackgroundSymbol'

const sources = (element: Element | null) =>
  [...(element?.querySelectorAll('img') ?? [])].map((layer) => layer.getAttribute('src'))

describe('BackgroundSymbol', () => {
  it('renders a decorative element hidden from assistive tech', () => {
    const { container } = render(<BackgroundSymbol className="absolute left-0 top-0" />)
    const symbol = container.firstElementChild
    expect(symbol).toHaveAttribute('aria-hidden', 'true')
    expect(symbol).toHaveClass('opacity-30', 'absolute', 'left-0', 'top-0')
    expect(sources(symbol)).toEqual(['/symbol/symbol-1.svg', '/symbol/symbol-2.svg'])
  })

  it('uses the opaque green layers in the highlight tone', () => {
    const { container } = render(<BackgroundSymbol tone="highlight" className="relative" />)
    const symbol = container.firstElementChild
    expect(symbol).toHaveAttribute('aria-hidden', 'true')
    expect(symbol).not.toHaveClass('opacity-30')
    expect(symbol).toHaveClass('relative')
    expect(sources(symbol)).toEqual(['/symbol/symbol-highlight-1.svg', '/symbol/symbol-highlight-2.svg'])
  })
})
