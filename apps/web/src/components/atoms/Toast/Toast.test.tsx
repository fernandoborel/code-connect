import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Toast } from './Toast'

describe('Toast', () => {
  it('keeps an empty live region when there is no message', () => {
    render(<Toast />)
    const status = screen.getByRole('status')
    expect(status).toHaveAttribute('aria-live', 'polite')
    expect(status).toBeEmptyDOMElement()
  })

  it('shows the message', () => {
    render(<Toast message="Link copiado!" />)
    expect(screen.getByRole('status')).toHaveTextContent('Link copiado!')
  })
})
