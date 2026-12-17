import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ProfileStats } from './ProfileStats'

describe('ProfileStats', () => {
  it('renders the counters as a description list, number first', () => {
    const { container } = render(<ProfileStats postsCount={3} connectionsCount={25} />)
    expect(screen.getByText('Projetos')).toBeInTheDocument()
    expect(screen.getByText('3')).toHaveClass('font-semibold')
    expect(screen.getByText('Conexões')).toBeInTheDocument()
    expect(screen.getByText('25')).toBeInTheDocument()
    expect(container.querySelector('dl')).toHaveTextContent('Projetos3Conexões25')
  })

  it('uses the singular for one', () => {
    render(<ProfileStats postsCount={1} connectionsCount={1} />)
    expect(screen.getByText('Projeto')).toBeInTheDocument()
    expect(screen.getByText('Conexão')).toBeInTheDocument()
  })

  it('formats big numbers in pt-BR', () => {
    render(<ProfileStats postsCount={0} connectionsCount={1200} />)
    expect(screen.getByText('1.200')).toBeInTheDocument()
  })
})
