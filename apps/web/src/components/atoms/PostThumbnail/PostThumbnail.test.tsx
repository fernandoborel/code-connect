import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PostThumbnail } from './PostThumbnail'

describe('PostThumbnail', () => {
  it('renders the image inside the feed frame by default', () => {
    const { container } = render(<PostThumbnail src="/media/seed/post-1.png" alt="Projeto X" />)
    expect(screen.getByRole('img', { name: 'Projeto X' })).toHaveAttribute('src', '/media/seed/post-1.png')
    expect(container.firstChild).toHaveClass('h-60', 'rounded-t-lg', 'bg-input')
  })

  it.each([null, undefined, ''])('shows the placeholder when src is %s', (src) => {
    render(<PostThumbnail src={src} alt="Projeto X" />)
    expect(screen.getByRole('img', { name: 'Projeto X (sem imagem)' })).toBeInTheDocument()
    expect(screen.getByText('Sem imagem')).toBeInTheDocument()
  })

  it('falls back to the placeholder when the image fails to load', () => {
    render(<PostThumbnail src="/quebrada.png" alt="Projeto X" />)
    fireEvent.error(screen.getByRole('img', { name: 'Projeto X' }))
    expect(screen.getByTestId('thumbnail-placeholder')).toBeInTheDocument()
  })

  it('tries again when the src changes after a failure', () => {
    const { rerender } = render(<PostThumbnail src="/quebrada.png" alt="Projeto X" />)
    fireEvent.error(screen.getByRole('img', { name: 'Projeto X' }))
    rerender(<PostThumbnail src="/nova.png" alt="Projeto X" />)
    expect(screen.getByRole('img', { name: 'Projeto X' })).toHaveAttribute('src', '/nova.png')
  })

  it('renders the details size and fully rounded frame', () => {
    const { container } = render(
      <PostThumbnail src="/a.png" alt="Projeto X" size="details" rounded="all" className="mt-2" />,
    )
    expect(container.firstChild).toHaveClass('rounded-lg', 'mt-2')
    expect(container.firstChild).not.toHaveClass('h-60')
    expect(container.querySelector('.h-80')).not.toBeNull()
  })
})
