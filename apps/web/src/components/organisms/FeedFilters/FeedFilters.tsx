import { Tag } from '../../atoms/Tag'
import { SearchBox } from '../../molecules/SearchBox'
import { Tabs } from '../../molecules/Tabs'

export type FeedSort = 'recent' | 'popular'

export interface FeedFiltersProps {
  query: string
  onQueryChange: (query: string) => void
  onQuerySubmit?: (query: string) => void
  /** Tags filtrando o feed (removíveis). */
  activeTags: string[]
  /** Tags sugeridas (as mais usadas), fora as já ativas. */
  suggestedTags: string[]
  onAddTag: (tag: string) => void
  onRemoveTag: (tag: string) => void
  /** Limpa busca e tags. */
  onClear: () => void
  sort: FeedSort
  onSortChange: (sort: FeedSort) => void
  className?: string
}

const sortTabs = [
  { value: 'recent' as const, label: 'Recentes' },
  { value: 'popular' as const, label: 'Populares' },
]

/** Busca, filtros por tag ("Limpar tudo") e abas Recentes/Populares do topo do feed. */
export function FeedFilters({
  query,
  onQueryChange,
  onQuerySubmit,
  activeTags,
  suggestedTags,
  onAddTag,
  onRemoveTag,
  onClear,
  sort,
  onSortChange,
  className = '',
}: FeedFiltersProps) {
  const active = new Set(activeTags.map((tag) => tag.toLowerCase()))
  const suggestions = suggestedTags.filter((tag) => !active.has(tag.toLowerCase()))
  const hasFilters = activeTags.length > 0 || query.trim() !== ''

  return (
    <div className={`flex flex-col gap-10 lg:gap-14 ${className}`}>
      <div className="flex flex-col gap-4">
        <SearchBox value={query} onChange={onQueryChange} onSubmit={onQuerySubmit} />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 md:gap-6">
            {activeTags.length > 0 && (
              <ul aria-label="Filtros ativos" className="flex flex-wrap items-center gap-3 md:gap-6">
                {activeTags.map((tag) => (
                  <li key={tag}>
                    <Tag label={tag} onRemove={() => onRemoveTag(tag)} removeLabel={`Remover filtro ${tag}`} />
                  </li>
                ))}
              </ul>
            )}
            {suggestions.length > 0 && (
              <ul aria-label="Filtrar por tag" className="flex flex-wrap items-center gap-3 md:gap-6">
                {suggestions.map((tag) => (
                  <li key={tag}>
                    <Tag label={tag} onClick={() => onAddTag(tag)} />
                  </li>
                ))}
              </ul>
            )}
          </div>
          {hasFilters && (
            <button
              type="button"
              onClick={onClear}
              className="cursor-pointer rounded text-lg/normal text-input transition hover:text-offwhite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Limpar tudo
            </button>
          )}
        </div>
      </div>
      <Tabs label="Ordenar posts" items={sortTabs} value={sort} onChange={onSortChange} />
    </div>
  )
}
