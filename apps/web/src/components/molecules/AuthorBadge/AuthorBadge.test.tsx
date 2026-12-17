import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AuthorBadge } from './AuthorBadge'

describe('AuthorBadge', () => {
  it('shows the avatar initials and the @handle', () => {
    render(<AuthorBadge name="Julio Silva" handle="julio" />)
    expect(screen.getByText('@julio', { exact: false })).toBeInTheDocument()
    expect(screen.getByTestId('avatar-initials')).toHaveTextContent('JS')
  })

  it('announces who published the post to screen readers', () => {
    const { container } = render(<AuthorBadge name="Julio" handle="julio" />)
    expect(container).toHaveTextContent('Publicado por @julio')
  })

  it('uses the avatar photo when given', () => {
    const { container } = render(<AuthorBadge name="Julio" handle="julio" avatarUrl="/julio.png" />)
    expect(container.querySelector('img')).toHaveAttribute('src', '/julio.png')
  })
})
