import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearToken, likePost, listPosts, listTags, setToken, sharePost, unlikePost } from '../../../api'
import { httpError } from '../../../api/testAdapter'
import { makeSummary, page } from '../testData'
import { FeedPage } from './FeedPage'

vi.mock('../../../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../api')>()),
  listPosts: vi.fn(),
  listTags: vi.fn(),
  likePost: vi.fn(),
  unlikePost: vi.fn(),
  sharePost: vi.fn(),
}))

function LocationProbe() {
  const location = useLocation()
  return (
    <p data-testid="location">
      {location.pathname}
      {location.search} {JSON.stringify(location.state)}
    </p>
  )
}

function renderFeed(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/"
          element={
            <>
              <FeedPage />
              <LocationProbe />
            </>
          }
        />
        <Route path="*" element={<LocationProbe />} />
      </Routes>
    </MemoryRouter>,
  )
}

const posts = [
  makeSummary({ id: 'p1', title: 'Post com imagem' }),
  makeSummary({ id: 'p2', title: 'Post sem imagem', thumbnailUrl: null, likesCount: 5, likedByMe: true }),
]

describe('FeedPage', () => {
  beforeEach(() => {
    vi.mocked(listPosts).mockResolvedValue(page(posts))
    vi.mocked(listTags).mockResolvedValue(page([{ name: 'React', postCount: 8 }, { name: 'CSS', postCount: 3 }]))
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.mocked(listPosts).mockReset()
    vi.mocked(likePost).mockReset()
    vi.mocked(unlikePost).mockReset()
    vi.mocked(sharePost).mockReset()
    clearToken()
  })

  it('loads the recent posts for anonymous users, with placeholders for posts without image', async () => {
    renderFeed()
    expect(screen.getByText('Carregando posts…')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { level: 2, name: 'Post com imagem' })).toBeInTheDocument()
    expect(listPosts).toHaveBeenCalledWith({ q: '', tags: [], sort: '-createdAt', page: 1, pageSize: 12 })
    expect(screen.getByRole('img', { name: 'Imagem do projeto Post sem imagem (sem imagem)' })).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /^Entre para curtir/ })).toHaveLength(2)
    expect(document.title).toBe('Feed | Code Connect')
  })

  it('suggests the most used tags', async () => {
    renderFeed()
    const suggestions = await screen.findByRole('list', { name: 'Filtrar por tag' })
    expect(within(suggestions).getByRole('button', { name: 'React' })).toBeInTheDocument()
    expect(listTags).toHaveBeenCalledWith({ pageSize: 6 })
  })

  it('reads search, tags and sort from the URL', async () => {
    renderFeed('/?q=react&tags=CSS&sort=-likes')
    await screen.findByText('Post com imagem')
    expect(listPosts).toHaveBeenCalledWith({ q: 'react', tags: ['CSS'], sort: '-likes', page: 1, pageSize: 12 })
    expect(screen.getByRole('searchbox')).toHaveValue('react')
    expect(screen.getByRole('tab', { name: 'Populares' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('button', { name: 'Remover filtro CSS' })).toBeInTheDocument()
  })

  it('searches after the user stops typing (debounced) and updates the URL', async () => {
    renderFeed()
    await screen.findByText('Post com imagem')
    vi.mocked(listPosts).mockClear()
    await userEvent.type(screen.getByRole('searchbox'), 'reac')
    expect(listPosts).not.toHaveBeenCalled()
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/?q=reac'))
    await waitFor(() =>
      expect(listPosts).toHaveBeenCalledWith({ q: 'reac', tags: [], sort: '-createdAt', page: 1, pageSize: 12 }),
    )
    expect(listPosts).toHaveBeenCalledOnce()
  })

  it('searches right away on Enter', async () => {
    renderFeed()
    await screen.findByText('Post com imagem')
    await userEvent.type(screen.getByRole('searchbox'), 'css{Enter}')
    expect(screen.getByTestId('location')).toHaveTextContent('/?q=css')
  })

  it('adds and removes tag filters, and clears everything', async () => {
    renderFeed('/?q=x')
    await screen.findByText('Post com imagem')
    await userEvent.click(await screen.findByRole('button', { name: 'React' }))
    expect(screen.getByTestId('location')).toHaveTextContent('/?q=x&tags=React')
    await userEvent.click(screen.getByRole('button', { name: 'CSS' }))
    expect(screen.getByTestId('location')).toHaveTextContent('/?q=x&tags=React&tags=CSS')
    await userEvent.click(screen.getByRole('button', { name: 'Remover filtro React' }))
    expect(screen.getByTestId('location')).toHaveTextContent('/?q=x&tags=CSS')
    await userEvent.click(screen.getByRole('button', { name: 'Limpar tudo' }))
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/ /)
    expect(screen.getByRole('searchbox')).toHaveValue('')
  })

  it('switches between recent and popular', async () => {
    renderFeed()
    await screen.findByText('Post com imagem')
    await userEvent.click(screen.getByRole('tab', { name: 'Populares' }))
    expect(screen.getByTestId('location')).toHaveTextContent('/?sort=-likes')
    await waitFor(() => expect(listPosts).toHaveBeenLastCalledWith(expect.objectContaining({ sort: '-likes' })))
    await userEvent.click(screen.getByRole('tab', { name: 'Recentes' }))
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/ /)
  })

  it('shows the empty state', async () => {
    vi.mocked(listPosts).mockResolvedValue(page([]))
    renderFeed('/?q=nada')
    expect(await screen.findByText('Nenhum post encontrado para esses filtros.')).toBeInTheDocument()
  })

  it('shows an error with a retry button', async () => {
    vi.mocked(listPosts).mockRejectedValueOnce(httpError(500))
    renderFeed()
    expect(await screen.findByRole('alert')).toHaveTextContent('Ocorreu um erro inesperado')
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findByText('Post com imagem')).toBeInTheDocument()
  })

  it('loads more posts', async () => {
    vi.mocked(listPosts)
      .mockResolvedValueOnce(page([posts[0]], 2))
      .mockResolvedValueOnce(page([posts[0], posts[1]], 2, 2))
    renderFeed()
    await screen.findByText('Post com imagem')
    await userEvent.click(screen.getByRole('button', { name: 'Carregar mais' }))
    expect(await screen.findByText('Post sem imagem')).toBeInTheDocument()
    expect(listPosts).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }))
    expect(screen.getAllByRole('article')).toHaveLength(2)
    expect(screen.queryByRole('button', { name: 'Carregar mais' })).not.toBeInTheDocument()
  })

  it('keeps the loaded posts if loading more fails', async () => {
    vi.mocked(listPosts).mockResolvedValueOnce(page([posts[0]], 2)).mockRejectedValueOnce(httpError(500))
    renderFeed()
    await screen.findByText('Post com imagem')
    await userEvent.click(screen.getByRole('button', { name: 'Carregar mais' }))
    expect(await screen.findByRole('button', { name: 'Carregar mais' })).toBeEnabled()
    expect(screen.getAllByRole('article')).toHaveLength(1)
  })

  it('likes and unlikes optimistically when logged in', async () => {
    setToken('jwt', false)
    vi.mocked(likePost).mockResolvedValue()
    vi.mocked(unlikePost).mockResolvedValue()
    renderFeed()
    await userEvent.click(await screen.findByRole('button', { name: 'Curtir: 2' }))
    expect(likePost).toHaveBeenCalledWith('p1')
    expect(screen.getByRole('button', { name: 'Curtir: 3' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Curtir: 5' }))
    expect(unlikePost).toHaveBeenCalledWith('p2')
    expect(screen.getByRole('button', { name: 'Curtir: 4' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('rolls back the like and warns when the API fails', async () => {
    setToken('jwt', false)
    vi.mocked(likePost).mockRejectedValue(httpError(500))
    renderFeed()
    await userEvent.click(await screen.findByRole('button', { name: 'Curtir: 2' }))
    expect(await screen.findByRole('button', { name: 'Curtir: 2' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('status')).toHaveTextContent('Não foi possível registrar a curtida')
  })

  it('sends the user to login when the session expired while liking', async () => {
    setToken('jwt', false)
    vi.mocked(likePost).mockRejectedValue(httpError(401))
    renderFeed('/?q=x')
    await userEvent.click(await screen.findByRole('button', { name: 'Curtir: 2' }))
    expect(await screen.findByText('/login {"from":"/?q=x"}')).toBeInTheDocument()
  })

  it('copies the post link when the browser cannot share', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    renderFeed()
    const [first] = await screen.findAllByRole('button', { name: /^Compartilhar/ })
    await userEvent.click(first)
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/posts/p1`)
    expect(await screen.findByRole('status')).toHaveTextContent('Link copiado!')
  })

  it('uses the native share sheet when available and hides the notice after a while', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'share', { value: share, configurable: true })
    const writeText = vi.fn().mockRejectedValue(new Error('denied'))
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    renderFeed()
    const [first] = await screen.findAllByRole('button', { name: /^Compartilhar/ })
    await userEvent.click(first)
    expect(share).toHaveBeenCalledWith({ title: 'Post com imagem', url: `${window.location.origin}/posts/p1` })
    expect(writeText).not.toHaveBeenCalled()

    // Sem share (cancelado com erro diferente de AbortError) e sem clipboard: mostra o link para copiar.
    share.mockRejectedValueOnce(new Error('falhou'))
    vi.useFakeTimers({ shouldAdvanceTime: true })
    await userEvent.click(first)
    expect(await screen.findByRole('status')).toHaveTextContent('Copie o link:')
    act(() => vi.advanceTimersByTime(3000))
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true })
  })

  it('registers the share when logged in, with an optimistic counter and rollback', async () => {
    setToken('jwt', false)
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    vi.mocked(listPosts).mockResolvedValue(page([makeSummary({ id: 'p1', sharesCount: 3 })]))
    vi.mocked(sharePost).mockResolvedValueOnce(undefined)
    renderFeed()
    await userEvent.click(await screen.findByRole('button', { name: 'Compartilhar: 3' }))
    expect(sharePost).toHaveBeenCalledWith('p1')
    expect(await screen.findByRole('button', { name: 'Compartilhar: 4' })).toBeInTheDocument()

    // Já compartilhado: chama de novo (idempotente), sem somar.
    vi.mocked(sharePost).mockRejectedValueOnce(httpError(500))
    await userEvent.click(screen.getByRole('button', { name: 'Compartilhar: 4' }))
    expect(sharePost).toHaveBeenCalledTimes(2)
    expect(screen.getByRole('button', { name: 'Compartilhar: 4' })).toBeInTheDocument()
  })

  it('rolls back the share counter when the API fails', async () => {
    setToken('jwt', false)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: vi.fn().mockResolvedValue(undefined) }, configurable: true })
    vi.mocked(listPosts).mockResolvedValue(page([makeSummary({ id: 'p1', sharesCount: 1 })]))
    vi.mocked(sharePost).mockRejectedValueOnce(httpError(500))
    renderFeed()
    await userEvent.click(await screen.findByRole('button', { name: 'Compartilhar: 1' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Compartilhar: 1' })).toBeInTheDocument())
  })

  it('does not register shares without a session', async () => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: vi.fn().mockResolvedValue(undefined) }, configurable: true })
    renderFeed()
    const [first] = await screen.findAllByRole('button', { name: /Compartilhar/ })
    await userEvent.click(first)
    expect(sharePost).not.toHaveBeenCalled()
  })
})
