import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { clearToken, getCurrentUser, getToken, listPosts, listTags, login, setToken } from './api'
import { SessionProvider } from './session'

vi.mock('./api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./api')>()),
  getCurrentUser: vi.fn(),
  listPosts: vi.fn(),
  listTags: vi.fn(),
  login: vi.fn(),
}))

const ana = { id: '1', name: 'Ana', email: 'ana@email.com', createdAt: '2026-01-01T00:00:00Z' }

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <SessionProvider>
        <App />
      </SessionProvider>
    </MemoryRouter>,
  )
}

describe('App', () => {
  beforeEach(() => {
    vi.mocked(listPosts).mockResolvedValue({ items: [], page: 1, pageSize: 12, totalCount: 0 })
    vi.mocked(listTags).mockResolvedValue({ items: [], page: 1, pageSize: 6, totalCount: 0 })
    vi.mocked(getCurrentUser).mockResolvedValue(ana)
  })

  afterEach(() => {
    clearToken()
    vi.mocked(getCurrentUser).mockReset()
    vi.mocked(login).mockReset()
  })

  it('renders the public feed at /, with a "Login" link in the menu', async () => {
    renderAt('/')
    expect(screen.getByRole('heading', { level: 1, name: 'Feed de projetos' })).toBeInTheDocument()
    expect(await screen.findByText('Nenhum post encontrado.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Login' })).toHaveAttribute('href', '/login')
  })

  it('renders the login page at /login', () => {
    renderAt('/login')
    expect(screen.getByRole('heading', { level: 1, name: 'Login' })).toBeInTheDocument()
  })

  it('renders the register page at /cadastro', () => {
    renderAt('/cadastro')
    expect(screen.getByRole('heading', { level: 1, name: 'Cadastro' })).toBeInTheDocument()
  })

  it('redirects unknown routes to the feed', () => {
    renderAt('/nao-existe')
    expect(screen.getByRole('heading', { level: 1, name: 'Feed de projetos' })).toBeInTheDocument()
  })

  it('navigates between login and register through the footer links', async () => {
    renderAt('/login')
    await userEvent.click(screen.getByRole('link', { name: 'Crie seu cadastro!' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Cadastro' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('link', { name: 'Faça seu login!' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Login' })).toBeInTheDocument()
  })

  it('protects /publicar, sending anonymous users to login', () => {
    renderAt('/publicar')
    expect(screen.getByRole('heading', { level: 1, name: 'Login' })).toBeInTheDocument()
  })

  it('sends authenticated users from login and register to the feed', () => {
    setToken('jwt', false)
    renderAt('/cadastro')
    expect(screen.getByRole('heading', { level: 1, name: 'Feed de projetos' })).toBeInTheDocument()
  })

  it('logs in from the menu and comes back to the page, with "Sair" in the menu', async () => {
    vi.mocked(login).mockResolvedValue({ accessToken: 'jwt', tokenType: 'Bearer', expiresIn: 3600 })
    renderAt('/publicar')
    await userEvent.type(screen.getByLabelText('Email'), 'ana@email.com')
    await userEvent.type(screen.getByLabelText('Senha'), 'segredo123')
    await userEvent.click(screen.getByRole('button', { name: 'Login' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Novo projeto' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sair' })).toBeInTheDocument()
  })

  it('logs out from the menu, staying on the feed with "Login" back', async () => {
    setToken('jwt', false)
    renderAt('/')
    await userEvent.click(screen.getByRole('button', { name: 'Sair' }))
    expect(getToken()).toBeNull()
    expect(screen.getByRole('link', { name: 'Login' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Feed de projetos' })).toBeInTheDocument()
  })

  it('leaves /publicar for the feed on logout', async () => {
    setToken('jwt', false)
    renderAt('/publicar')
    await userEvent.click(screen.getByRole('button', { name: 'Sair' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Feed de projetos' })).toBeInTheDocument()
  })
})
