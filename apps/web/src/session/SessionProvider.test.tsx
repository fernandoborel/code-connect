import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearToken, getCurrentUser, getToken, setToken } from '../api'
import { httpError } from '../api/testAdapter'
import { SessionProvider } from './SessionProvider'
import { useSession } from './useSession'

vi.mock('../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api')>()),
  getCurrentUser: vi.fn(),
}))

const ana = {
  id: '1',
  name: 'Ana',
  email: 'ana@email.com',
  handle: 'ana',
  bio: null,
  avatarUrl: null,
  createdAt: '2026-01-01T00:00:00Z',
}

function Probe() {
  const { authenticated, user, logout, refresh } = useSession()
  return (
    <div>
      <p>{authenticated ? 'logado' : 'anônimo'}</p>
      <p>{user ? user.name : 'sem usuário'}</p>
      <button onClick={logout}>sair</button>
      <button onClick={refresh}>atualizar</button>
    </div>
  )
}

describe('SessionProvider', () => {
  afterEach(() => {
    clearToken()
    vi.mocked(getCurrentUser).mockReset()
  })

  it('starts anonymous without a token and does not call the API', () => {
    render(<SessionProvider><Probe /></SessionProvider>)
    expect(screen.getByText('anônimo')).toBeInTheDocument()
    expect(getCurrentUser).not.toHaveBeenCalled()
  })

  it('is authenticated right away with a token and loads the user', async () => {
    setToken('jwt', false)
    vi.mocked(getCurrentUser).mockResolvedValue(ana)
    render(<SessionProvider><Probe /></SessionProvider>)
    expect(screen.getByText('logado')).toBeInTheDocument()
    expect(await screen.findByText('Ana')).toBeInTheDocument()
  })

  it('drops the session when /users/me answers 401', async () => {
    setToken('jwt', false)
    vi.mocked(getCurrentUser).mockRejectedValue(httpError(401))
    render(<SessionProvider><Probe /></SessionProvider>)
    expect(await screen.findByText('anônimo')).toBeInTheDocument()
    expect(getToken()).toBeNull()
  })

  it('keeps the session on other errors (ex.: network)', async () => {
    setToken('jwt', false)
    vi.mocked(getCurrentUser).mockRejectedValue(new Error('offline'))
    render(<SessionProvider><Probe /></SessionProvider>)
    await waitFor(() => expect(getCurrentUser).toHaveBeenCalled())
    expect(screen.getByText('logado')).toBeInTheDocument()
  })

  it('logs out, clearing the token', async () => {
    setToken('jwt', false)
    vi.mocked(getCurrentUser).mockResolvedValue(ana)
    render(<SessionProvider><Probe /></SessionProvider>)
    await screen.findByText('Ana')
    await userEvent.click(screen.getByRole('button', { name: 'sair' }))
    expect(screen.getByText('anônimo')).toBeInTheDocument()
    expect(screen.getByText('sem usuário')).toBeInTheDocument()
    expect(getToken()).toBeNull()
  })

  it('refresh picks up a token saved after login', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(ana)
    render(<SessionProvider><Probe /></SessionProvider>)
    act(() => setToken('jwt', true))
    await userEvent.click(screen.getByRole('button', { name: 'atualizar' }))
    expect(screen.getByText('logado')).toBeInTheDocument()
    expect(await screen.findByText('Ana')).toBeInTheDocument()
  })

  it('refresh reloads the user with the same token (ex.: after editing the profile)', async () => {
    setToken('jwt', false)
    vi.mocked(getCurrentUser).mockResolvedValueOnce(ana).mockResolvedValueOnce({ ...ana, name: 'Ana Souza' })
    render(<SessionProvider><Probe /></SessionProvider>)
    await screen.findByText('Ana')
    await userEvent.click(screen.getByRole('button', { name: 'atualizar' }))
    expect(await screen.findByText('Ana Souza')).toBeInTheDocument()
    expect(getCurrentUser).toHaveBeenCalledTimes(2)
  })
})

describe('useSession without provider', () => {
  afterEach(() => clearToken())

  it('falls back to the stored token', () => {
    setToken('jwt', false)
    render(<Probe />)
    expect(screen.getByText('logado')).toBeInTheDocument()
  })
})
