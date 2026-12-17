import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CodeBlock } from './CodeBlock'

describe('CodeBlock', () => {
  it('renders the title and the code preserving line breaks', () => {
    const code = 'const a = 1\nconst b = 2'
    const { container } = render(<CodeBlock code={code} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Código:' })).toBeInTheDocument()
    const pre = container.querySelector('pre')
    expect(pre?.textContent).toBe(code)
    expect(pre).toHaveClass('font-mono')
    expect(pre).toHaveAttribute('tabindex', '0')
  })

  it('accepts a custom title', () => {
    render(<CodeBlock code="x" title="Trecho" />)
    expect(screen.getByRole('region', { name: 'Trecho' })).toBeInTheDocument()
  })
})
