import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Avatar } from './Avatar'

describe('Avatar', () => {
  it('shows the initials of first and last names when there is no photo', () => {
    render(<Avatar name="Marcela Lins" />)
    const avatar = screen.getByTestId('avatar-initials')
    expect(avatar).toHaveTextContent('ML')
    expect(avatar).toHaveAttribute('aria-hidden', 'true')
    expect(avatar).toHaveStyle({ width: '32px', height: '32px' })
  })

  it('uses up to two letters of a single name', () => {
    render(<Avatar name="julio" size={40} />)
    expect(screen.getByTestId('avatar-initials')).toHaveTextContent('JU')
  })

  it('renders a decorative image when a photo is given', () => {
    const { container } = render(<Avatar name="Ana" src="/ana.png" />)
    const img = container.querySelector('img')
    expect(img).toHaveAttribute('src', '/ana.png')
    expect(img).toHaveAttribute('alt', '')
    expect(img).toHaveAttribute('width', '32')
  })
})
