import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CommentItem } from './CommentItem'

describe('CommentItem', () => {
  it('renders the author handle and the comment body', () => {
    render(<CommentItem author={{ name: 'Marcia', handle: 'marcia' }} body="Muito bom!" />)
    const article = screen.getByRole('article')
    expect(article).toHaveTextContent('@marcia')
    expect(article).toHaveTextContent('Muito bom!')
    expect(screen.getByText('@marcia')).toHaveClass('font-semibold')
    expect(screen.getByTestId('avatar-initials')).toHaveTextContent('MA')
  })

  it('renders the actions below the text', () => {
    render(
      <CommentItem author={{ name: 'Ana', handle: 'ana' }} body="Oi">
        <button>Responder</button>
      </CommentItem>,
    )
    expect(screen.getByRole('button', { name: 'Responder' })).toBeInTheDocument()
  })
})
