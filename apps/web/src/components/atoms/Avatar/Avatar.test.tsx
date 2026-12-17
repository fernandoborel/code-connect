import { fireEvent, render, screen } from '@testing-library/react'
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

  it('scales the initials with the size', () => {
    render(<Avatar name="Julio" size={128} />)
    expect(screen.getByTestId('avatar-initials')).toHaveClass('text-3xl')
  })

  it('falls back to the initials when the photo fails to load', () => {
    const { container } = render(<Avatar name="Ana Souza" src="/quebrada.png" />)
    fireEvent.error(container.querySelector('img')!)
    expect(container.querySelector('img')).toBeNull()
    expect(screen.getByTestId('avatar-initials')).toHaveTextContent('AS')
  })

  it('uses responsive sizes in the profile variant', () => {
    const { container, rerender } = render(<Avatar name="Julio" src="/julio.png" variant="profile" />)
    const img = container.querySelector('img')
    expect(img).toHaveClass('size-32', 'md:size-48', 'lg:size-64')
    expect(img).toHaveAttribute('width', '256')
    rerender(<Avatar name="Julio" variant="profile" />)
    const initials = screen.getByTestId('avatar-initials')
    expect(initials).toHaveClass('lg:size-64')
    expect(initials).not.toHaveAttribute('style')
  })
})
