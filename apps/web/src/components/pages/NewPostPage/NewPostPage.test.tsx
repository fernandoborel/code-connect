import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearToken, createPost, setToken } from '../../../api'
import { httpError } from '../../../api/testAdapter'
import { makePost } from '../testData'
import { NewPostPage } from './NewPostPage'

vi.mock('../../../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../api')>()),
  createPost: vi.fn(),
}))

function LocationProbe() {
  const location = useLocation()
  return (
    <p data-testid="location">
      {location.pathname} {JSON.stringify(location.state)}
    </p>
  )
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/publicar']}>
      <Routes>
        <Route path="/publicar" element={<NewPostPage />} />
        <Route path="*" element={<LocationProbe />} />
      </Routes>
    </MemoryRouter>,
  )
}

async function fillForm() {
  await userEvent.type(screen.getByRole('textbox', { name: 'Nome do projeto' }), 'Meu projeto')
  await userEvent.type(screen.getByRole('textbox', { name: 'Descrição' }), 'Uma descrição')
  await userEvent.type(screen.getByRole('textbox', { name: 'Tags' }), 'React{Enter}')
}

describe('NewPostPage', () => {
  afterEach(() => {
    vi.mocked(createPost).mockReset()
    clearToken()
  })

  it('redirects anonymous users to the login, coming back afterwards', () => {
    renderPage()
    expect(screen.getByTestId('location')).toHaveTextContent('/login {"from":"/publicar"}')
  })

  it('renders the form for authenticated users', () => {
    setToken('token', false)
    renderPage()
    expect(screen.getByRole('form', { name: 'Novo projeto' })).toBeInTheDocument()
    expect(document.title).toBe('Publicar | Code Connect')
  })

  it('publishes the post and opens it', async () => {
    setToken('token', false)
    vi.mocked(createPost).mockResolvedValue(makePost({ id: 'novo' }))
    renderPage()
    await fillForm()
    await userEvent.click(screen.getByRole('button', { name: 'Publicar' }))
    expect(createPost).toHaveBeenCalledWith({
      title: 'Meu projeto',
      description: 'Uma descrição',
      code: undefined,
      tags: ['React'],
      thumbnail: null,
    })
    expect(await screen.findByTestId('location')).toHaveTextContent('/posts/novo')
  })

  it('shows field errors returned by the API', async () => {
    setToken('token', false)
    vi.mocked(createPost).mockRejectedValue(
      httpError(400, { title: 'Erro de validação', status: 400, errors: { title: ['Nome muito longo.'] } }),
    )
    renderPage()
    await fillForm()
    await userEvent.click(screen.getByRole('button', { name: 'Publicar' }))
    expect(await screen.findByRole('textbox', { name: 'Nome do projeto' })).toHaveAccessibleDescription(
      'Nome muito longo.',
    )
  })

  it('shows a general error when the API fails', async () => {
    setToken('token', false)
    vi.mocked(createPost).mockRejectedValue(httpError(500, { title: 'Erro interno', status: 500 }))
    renderPage()
    await fillForm()
    await userEvent.click(screen.getByRole('button', { name: 'Publicar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Erro interno')
  })

  it('goes back to the feed when discarding', async () => {
    setToken('token', false)
    renderPage()
    await userEvent.click(screen.getByRole('button', { name: 'Descartar' }))
    expect(screen.getByTestId('location')).toHaveTextContent('/')
  })
})
