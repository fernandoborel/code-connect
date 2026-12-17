import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearToken, createComment, getPost, likePost, listComments, setToken } from '../../../api'
import { httpError } from '../../../api/testAdapter'
import { makeComment, makePost, page } from '../testData'
import { PostDetailsPage } from './PostDetailsPage'

vi.mock('../../../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../api')>()),
  getPost: vi.fn(),
  listComments: vi.fn(),
  createComment: vi.fn(),
  likePost: vi.fn(),
  unlikePost: vi.fn(),
  sharePost: vi.fn(),
}))

function LocationProbe() {
  const location = useLocation()
  return (
    <p data-testid="location">
      {location.pathname} {JSON.stringify(location.state)}
    </p>
  )
}

function renderDetails(path = '/posts/p1') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/posts/:postId" element={<PostDetailsPage />} />
        <Route path="*" element={<LocationProbe />} />
      </Routes>
    </MemoryRouter>,
  )
}

const thread = makeComment({
  id: 'c1',
  replies: [makeComment({ id: 'c2', parentId: 'c1', body: 'Concordo!', author: { id: 'u3', name: 'Gabriel', handle: 'gabriel', avatarUrl: null } })],
})

describe('PostDetailsPage', () => {
  beforeEach(() => {
    vi.mocked(getPost).mockResolvedValue(makePost())
    vi.mocked(listComments).mockResolvedValue(page([thread], 1, 1, 20))
  })

  afterEach(() => {
    vi.mocked(getPost).mockReset()
    vi.mocked(listComments).mockReset()
    vi.mocked(createComment).mockReset()
    vi.mocked(likePost).mockReset()
    clearToken()
  })

  it('shows the post, its code and comments to anonymous users', async () => {
    renderDetails()
    expect(screen.getByText('Carregando post…')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Dashboard com glassmorphism' })).toBeInTheDocument()
    expect(getPost).toHaveBeenCalledWith('p1')
    expect(listComments).toHaveBeenCalledWith('p1', { page: 1, pageSize: 20 })
    expect(screen.getByRole('heading', { name: 'Código:' })).toBeInTheDocument()
    expect(screen.getByText('const a = 1')).toBeInTheDocument()
    expect(await screen.findByText('Achei muito bom!')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Entre para comentar' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Responder' })).not.toBeInTheDocument()
    expect(document.title).toBe('Dashboard com glassmorphism | Code Connect')
  })

  it('hides the code block when the post has no code', async () => {
    vi.mocked(getPost).mockResolvedValue(makePost({ code: null }))
    renderDetails()
    await screen.findByRole('heading', { name: 'Dashboard com glassmorphism' })
    expect(screen.queryByRole('heading', { name: 'Código:' })).not.toBeInTheDocument()
  })

  it('shows "Post não encontrado" for unknown posts', async () => {
    vi.mocked(getPost).mockRejectedValue(httpError(404, { title: 'Not Found', status: 404 }))
    renderDetails()
    expect(await screen.findByRole('heading', { name: 'Post não encontrado' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Voltar para o feed' })).toHaveAttribute('href', '/')
    expect(document.title).toBe('Post não encontrado | Code Connect')
  })

  it('shows an error message when the post cannot be loaded', async () => {
    vi.mocked(getPost).mockRejectedValue(httpError(500, { title: 'Erro interno', status: 500 }))
    renderDetails()
    expect(await screen.findByRole('alert')).toHaveTextContent('Erro interno')
  })

  it('sends anonymous users to the login when they try to comment', async () => {
    renderDetails()
    await userEvent.click(await screen.findByRole('link', { name: 'Entre para comentar' }))
    expect(screen.getByTestId('location')).toHaveTextContent('/login {"from":"/posts/p1"}')
  })

  it('lets authenticated users comment and updates the counter', async () => {
    setToken('token', false)
    vi.mocked(createComment).mockResolvedValue(makeComment({ id: 'c9', body: 'Muito legal!' }))
    renderDetails()
    const field = await screen.findByRole('textbox', { name: 'Escreva um comentário' })
    await userEvent.type(field, 'Muito legal!')
    await userEvent.click(screen.getByRole('button', { name: 'Comentar' }))
    expect(createComment).toHaveBeenCalledWith('p1', { body: 'Muito legal!', parentId: undefined })
    expect(await screen.findByText('Muito legal!')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Comentários: 2' }).length).toBeGreaterThan(0)
  })

  it('adds replies to the thread', async () => {
    setToken('token', false)
    vi.mocked(createComment).mockResolvedValue(makeComment({ id: 'c10', parentId: 'c1', body: 'Valeu!' }))
    renderDetails()
    await userEvent.click(await screen.findByRole('button', { name: 'Responder' }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Responder @marcia' }), 'Valeu!')
    const form = screen.getByRole('textbox', { name: 'Responder @marcia' }).closest('form')!
    await userEvent.click(within(form).getByRole('button', { name: 'Responder' }))
    expect(createComment).toHaveBeenCalledWith('p1', { body: 'Valeu!', parentId: 'c1' })
    const replies = await screen.findByRole('list', { name: 'Respostas a @marcia' })
    expect(within(replies).getByText('Valeu!')).toBeInTheDocument()
  })

  it('shows the API error when the comment is rejected', async () => {
    setToken('token', false)
    vi.mocked(createComment).mockRejectedValue(
      httpError(400, { title: 'Erro de validação', status: 400, errors: { body: ['Comentário muito longo.'] } }),
    )
    renderDetails()
    await userEvent.type(await screen.findByRole('textbox', { name: 'Escreva um comentário' }), 'x')
    await userEvent.click(screen.getByRole('button', { name: 'Comentar' }))
    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'Escreva um comentário' })).toHaveAccessibleDescription(
        'Comentário muito longo.',
      ),
    )
  })

  it('loads more comments', async () => {
    vi.mocked(listComments)
      .mockResolvedValueOnce(page([thread], 2, 1, 20))
      .mockResolvedValueOnce(page([makeComment({ id: 'c3', body: 'Segundo comentário' })], 2, 2, 20))
    renderDetails()
    await userEvent.click(await screen.findByRole('button', { name: 'Carregar mais comentários' }))
    expect(listComments).toHaveBeenLastCalledWith('p1', { page: 2, pageSize: 20 })
    expect(await screen.findByText('Segundo comentário')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Carregar mais comentários' })).not.toBeInTheDocument()
  })

  it('likes the post optimistically when authenticated', async () => {
    setToken('token', false)
    vi.mocked(likePost).mockResolvedValue(undefined)
    renderDetails()
    await userEvent.click(await screen.findByRole('button', { name: 'Curtir: 2' }))
    expect(likePost).toHaveBeenCalledWith('p1')
    expect(screen.getByRole('button', { name: 'Curtir: 3' })).toHaveAttribute('aria-pressed', 'true')
  })
})
