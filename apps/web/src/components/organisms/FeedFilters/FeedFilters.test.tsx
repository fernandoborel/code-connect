import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { FeedFilters } from './FeedFilters'
import type { FeedFiltersProps } from './FeedFilters'

function renderFilters(props: Partial<FeedFiltersProps> = {}) {
  const handlers = {
    onQueryChange: vi.fn(),
    onQuerySubmit: vi.fn(),
    onAddTag: vi.fn(),
    onRemoveTag: vi.fn(),
    onClear: vi.fn(),
    onSortChange: vi.fn(),
  }
  render(
    <FeedFilters
      query=""
      activeTags={[]}
      suggestedTags={['React', 'CSS', 'Acessibilidade']}
      sort="recent"
      {...handlers}
      {...props}
    />,
  )
  return handlers
}

describe('FeedFilters', () => {
  it('renders the search, tag suggestions and sort tabs, without "Limpar tudo"', () => {
    renderFilters()
    expect(screen.getByRole('searchbox', { name: 'Buscar posts' })).toBeInTheDocument()
    const suggestions = screen.getByRole('list', { name: 'Filtrar por tag' })
    expect(within(suggestions).getAllByRole('button').map((b) => b.textContent)).toEqual([
      'React',
      'CSS',
      'Acessibilidade',
    ])
    expect(screen.getByRole('tab', { name: 'Recentes' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.queryByRole('button', { name: 'Limpar tudo' })).not.toBeInTheDocument()
  })

  it('reports typing and Enter in the search', async () => {
    const { onQueryChange, onQuerySubmit } = renderFilters({ query: 'react' })
    await userEvent.type(screen.getByRole('searchbox'), 's{Enter}')
    expect(onQueryChange).toHaveBeenCalledWith('reacts')
    expect(onQuerySubmit).toHaveBeenCalledWith('react')
  })

  it('adds a suggested tag', async () => {
    const { onAddTag } = renderFilters()
    await userEvent.click(screen.getByRole('button', { name: 'CSS' }))
    expect(onAddTag).toHaveBeenCalledWith('CSS')
  })

  it('shows active tags as removable and hides them from the suggestions (case-insensitive)', async () => {
    const { onRemoveTag } = renderFilters({ activeTags: ['react'] })
    const active = screen.getByRole('list', { name: 'Filtros ativos' })
    expect(active).toHaveTextContent('react')
    expect(within(screen.getByRole('list', { name: 'Filtrar por tag' })).queryByText('React')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Remover filtro react' }))
    expect(onRemoveTag).toHaveBeenCalledWith('react')
  })

  it('clears all filters', async () => {
    const { onClear } = renderFilters({ query: 'css' })
    await userEvent.click(screen.getByRole('button', { name: 'Limpar tudo' }))
    expect(onClear).toHaveBeenCalledOnce()
  })

  it('changes the sort', async () => {
    const { onSortChange } = renderFilters()
    await userEvent.click(screen.getByRole('tab', { name: 'Populares' }))
    expect(onSortChange).toHaveBeenCalledWith('popular')
  })
})
