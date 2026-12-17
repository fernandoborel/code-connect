import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Icon } from './Icon'

describe('Icon', () => {
  it.each([
    'account',
    'arrow-right',
    'chat',
    'check',
    'clipboard',
    'close',
    'code',
    'delete',
    'feed',
    'info',
    'login',
    'logout',
    'publish',
    'search',
    'share',
    'upload',
  ] as const)(
    'renders the %s icon hidden from assistive tech',
    (name) => {
      const { container } = render(<Icon name={name} />)
      const svg = container.querySelector('svg')
      expect(svg).toHaveAttribute('data-icon', name)
      expect(svg).toHaveAttribute('aria-hidden', 'true')
      expect(svg?.querySelector('path')).not.toBeNull()
    },
  )

  it('applies the size and extra props', () => {
    const { container } = render(<Icon name="check" size={16} className="text-primary" />)
    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('width', '16')
    expect(svg).toHaveAttribute('height', '16')
    expect(svg).toHaveClass('text-primary')
  })
})
