import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { listPosts, listTags, toApiError } from '../../../api'
import type { PostSort, PostSummaryResponse } from '../../../api'
import { useDebouncedValue } from '../../../hooks/useDebouncedValue'
import { useKeyedState } from '../../../hooks/useKeyedState'
import { useSession } from '../../../session'
import { Button } from '../../atoms/Button'
import { Toast } from '../../atoms/Toast'
import { FeedFilters } from '../../organisms/FeedFilters'
import type { FeedSort } from '../../organisms/FeedFilters'
import { PostCard } from '../../organisms/PostCard'
import { AppLayout } from '../../templates/AppLayout'
import { usePostInteractions } from '../usePostInteractions'
import type { PostPatch } from '../usePostInteractions'

export const FEED_PAGE_SIZE = 12
const SUGGESTED_TAGS = 6

type FeedState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; items: PostSummaryResponse[]; totalCount: number; page: number }

const LOADING: FeedState = { status: 'loading' }

const toApiSort = (sort: FeedSort): PostSort => (sort === 'popular' ? '-likes' : '-createdAt')

/**
 * Feed público (`/`). Busca (full-text na API), tags e ordenação ficam na URL
 * (`?q=&tags=&sort=`), então dá para compartilhar ou voltar a uma busca.
 */
export function FeedPage() {
  const session = useSession()
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const tags = params.getAll('tags')
  const sort: FeedSort = params.get('sort') === '-likes' ? 'popular' : 'recent'

  const [query, setQuery] = useState(q)
  const debouncedQuery = useDebouncedValue(query, 300)
  const [loadingMore, setLoadingMore] = useState(false)
  const [suggestedTags, setSuggestedTags] = useState<string[]>([])
  const [reloadKey, setReloadKey] = useState(0)

  // `setParams` muda a cada mudança de URL; o ref mantém `updateParams` estável, para que o efeito
  // do debounce só rode quando o texto assentar (e não reaplique um valor antigo).
  const setParamsRef = useRef(setParams)
  useEffect(() => {
    setParamsRef.current = setParams
  }, [setParams])
  const updateParams = useCallback((change: (next: URLSearchParams) => void, replace = false) => {
    setParamsRef.current(
      (current) => {
        const next = new URLSearchParams(current)
        change(next)
        return next
      },
      { replace },
    )
  }, [])

  // Digitação → URL (com debounce). Só reage ao valor "assentado" (não a mudanças de `q`),
  // para não desfazer um "Limpar tudo" com um valor antigo.
  const latestQ = useRef(q)
  useEffect(() => {
    latestQ.current = q
  }, [q])
  useEffect(() => {
    const value = debouncedQuery.trim()
    if (value === latestQ.current) return
    updateParams((next) => {
      if (value) next.set('q', value)
      else next.delete('q')
    }, true)
  }, [debouncedQuery, updateParams])

  // URL → campo (ex.: voltar/avançar no navegador), ajustando o estado durante o render.
  const [syncedQ, setSyncedQ] = useState(q)
  if (syncedQ !== q) {
    setSyncedQ(q)
    setQuery((current) => (current.trim() === q ? current : q))
  }

  const searchKey = JSON.stringify([q, tags, sort, session.authenticated, reloadKey])
  // O resultado pertence à busca que o gerou: se a busca mudou, o feed volta a "carregando".
  const [state, setResult, setState] = useKeyedState<FeedState>(searchKey, LOADING)
  useEffect(() => {
    let ignore = false
    const [query, tagFilter, currentSort] = JSON.parse(searchKey) as [string, string[], FeedSort]
    listPosts({ q: query, tags: tagFilter, sort: toApiSort(currentSort), page: 1, pageSize: FEED_PAGE_SIZE })
      .then((page) => {
        if (ignore) return
        setResult(searchKey, { status: 'ready', items: page.items, totalCount: page.totalCount, page: 1 })
      })
      .catch((error: unknown) => {
        if (ignore) return
        const apiError = toApiError(error)
        setResult(searchKey, { status: 'error', message: apiError.detail ?? apiError.title })
      })
    return () => {
      ignore = true
    }
  }, [searchKey, setResult])

  useEffect(() => {
    let ignore = false
    listTags({ pageSize: SUGGESTED_TAGS })
      .then((page) => {
        if (!ignore) setSuggestedTags(page.items.map((tag) => tag.name))
      })
      .catch(() => {
        // Sugestões são opcionais: sem elas o feed continua funcionando.
      })
    return () => {
      ignore = true
    }
  }, [])

  const patch = useCallback<PostPatch>(
    (postId, changes) => {
      setState((current) =>
        current.status === 'ready'
          ? { ...current, items: current.items.map((p) => (p.id === postId ? { ...p, ...changes } : p)) }
          : current,
      )
    },
    [setState],
  )
  const { toggleLike, share, notice } = usePostInteractions(patch)

  async function loadMore() {
    if (state.status !== 'ready') return
    setLoadingMore(true)
    try {
      const page = await listPosts({ q, tags, sort: toApiSort(sort), page: state.page + 1, pageSize: FEED_PAGE_SIZE })
      setState((current) => {
        if (current.status !== 'ready') return current
        const known = new Set(current.items.map((p) => p.id))
        return {
          status: 'ready',
          items: [...current.items, ...page.items.filter((p) => !known.has(p.id))],
          totalCount: page.totalCount,
          page: page.page,
        }
      })
    } catch {
      // Mantém o que já foi carregado; o botão continua disponível para tentar de novo.
    } finally {
      setLoadingMore(false)
    }
  }

  function addTag(tag: string) {
    if (tags.some((t) => t.toLowerCase() === tag.toLowerCase())) return
    updateParams((next) => next.append('tags', tag))
  }

  function removeTag(tag: string) {
    updateParams((next) => {
      const rest = next.getAll('tags').filter((t) => t !== tag)
      next.delete('tags')
      rest.forEach((t) => next.append('tags', t))
    })
  }

  function clearFilters() {
    setQuery('')
    updateParams((next) => {
      next.delete('q')
      next.delete('tags')
    })
  }

  function submitQuery(value: string) {
    updateParams((next) => {
      if (value.trim()) next.set('q', value.trim())
      else next.delete('q')
    }, true)
  }

  function changeSort(value: FeedSort) {
    updateParams((next) => {
      if (value === 'popular') next.set('sort', '-likes')
      else next.delete('sort')
    })
  }

  return (
    <>
      <title>Feed | Code Connect</title>
      <meta name="description" content="Veja, busque e filtre os projetos publicados pela comunidade do Code Connect." />
      <AppLayout authenticated={session.authenticated} onLogout={session.logout} activeItem="feed">
        <h1 className="sr-only">Feed de projetos</h1>
        <FeedFilters
          query={query}
          onQueryChange={setQuery}
          onQuerySubmit={submitQuery}
          activeTags={tags}
          suggestedTags={suggestedTags}
          onAddTag={addTag}
          onRemoveTag={removeTag}
          onClear={clearFilters}
          sort={sort}
          onSortChange={changeSort}
        />

        <section aria-label="Posts" aria-busy={state.status === 'loading'} className="flex flex-col gap-8">
          {state.status === 'loading' && <p className="text-center text-lg text-input">Carregando posts…</p>}

          {state.status === 'error' && (
            <div role="alert" className="flex flex-col items-center gap-4 text-center">
              <p className="text-lg text-danger">{state.message}</p>
              <div className="w-56">
                <Button variant="outline" size="sm" onClick={() => setReloadKey((k) => k + 1)}>
                  Tentar novamente
                </Button>
              </div>
            </div>
          )}

          {state.status === 'ready' && state.items.length === 0 && (
            <p className="text-center text-lg text-input">
              Nenhum post encontrado
              {q || tags.length ? ' para esses filtros' : ''}.
            </p>
          )}

          {state.status === 'ready' && state.items.length > 0 && (
            <>
              <ul className="grid gap-6 md:grid-cols-2">
                {state.items.map((post) => (
                  <li key={post.id} className="flex">
                    <PostCard
                      className="w-full"
                      post={post}
                      authenticated={session.authenticated}
                      onToggleLike={() => toggleLike(post)}
                      onShare={() => share(post)}
                    />
                  </li>
                ))}
              </ul>
              {state.items.length < state.totalCount && (
                <div className="w-full self-center sm:w-64">
                  <Button variant="outline" onClick={loadMore} disabled={loadingMore}>
                    {loadingMore ? 'Carregando…' : 'Carregar mais'}
                  </Button>
                </div>
              )}
            </>
          )}
        </section>
        <Toast message={notice} />
      </AppLayout>
    </>
  )
}
