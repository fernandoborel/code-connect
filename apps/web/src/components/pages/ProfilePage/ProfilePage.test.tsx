import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearToken, getProfile, listPosts, setToken } from '../../../api'
import { httpError } from '../../../api/testAdapter'
import { SessionContext } from '../../../session/SessionContext'
import type { Session } from '../../../session/SessionContext'
import { makeProfile, makeSummary, makeUser, page } from '../testData'
import { ProfilePage } from './ProfilePage'

vi.mock('../../../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../api')>()),
  getProfile: vi.fn(),
  listPosts: vi.fn(),
  likePost: vi.fn(),
  unlikePost: vi.fn(),
  sharePost: vi.fn(),
}))

function LocationProbe() {
  const location = useLocation()
  return <p data-testid="location">{`${location.pathname}${location.search}`}</p>
}

function renderProfile(path = '/perfil/julio', session?: Session) {
  const content: ReactNode = (
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/perfil/:handle"
          element={
            <>
              <ProfilePage />
              <LocationProbe />
            </>
          }
        />
      </Routes>
    </MemoryRouter>
  )
  return render(session ? <SessionContext value={session}>{content}</SessionContext> : content)
}

const ownerSession: Session = {
  authenticated: true,
  user: makeUser({ id: 'u1', handle: 'julio' }),
  refresh: () => {},
  logout: () => {},
}

describe('ProfilePage', () => {
  beforeEach(() => {
    vi.mocked(getProfile).mockResolvedValue(makeProfile())
    vi.mocked(listPosts).mockResolvedValue(page([makeSummary({ id: 'p1', title: 'Projeto do Julio' })]))
  })

  afterEach(() => {
    vi.mocked(getProfile).mockReset()
    vi.mocked(listPosts).mockReset()
    clearToken()
  })

  it('loads the public profile and the projects of the user', async () => {
    renderProfile()
    expect(screen.getByText('Carregando perfil…')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { level: 1, name: 'Julio Oliveira' })).toBeInTheDocument()
    expect(getProfile).toHaveBeenCalledWith('julio')
    expect(await screen.findByRole('heading', { level: 2, name: 'Projeto do Julio' })).toBeInTheDocument()
    expect(listPosts).toHaveBeenCalledWith({ authorId: 'u1', page: 1, pageSize: 12 })
    expect(screen.getByRole('tab', { name: 'Projetos' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('button', { name: /Seguir/ })).toBeDisabled()
    expect(document.title).toBe('Julio Oliveira (@julio) | Code Connect')
  })

  it('shows "Meus projetos", "Editar perfil" and the active menu item for the owner', async () => {
    renderProfile('/perfil/julio', ownerSession)
    expect(await screen.findByRole('tab', { name: 'Meus projetos' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Editar perfil' })).toHaveAttribute('href', '/perfil/editar')
    const nav = screen.getByRole('navigation', { name: 'Menu principal' })
    expect(within(nav).getByRole('link', { name: 'Perfil' })).toHaveAttribute('aria-current', 'page')
  })

  it('switches tabs, filtering the posts and keeping the tab in the URL', async () => {
    renderProfile()
    await screen.findByRole('heading', { level: 2, name: 'Projeto do Julio' })
    vi.mocked(listPosts).mockResolvedValue(page([makeSummary({ id: 'p9', title: 'Post curtido' })]))
    await userEvent.click(screen.getByRole('tab', { name: 'Aprovados' }))
    expect(await screen.findByRole('heading', { level: 2, name: 'Post curtido' })).toBeInTheDocument()
    expect(listPosts).toHaveBeenLastCalledWith({ likedBy: 'u1', page: 1, pageSize: 12 })
    expect(screen.getByTestId('location')).toHaveTextContent('/perfil/julio?aba=aprovados')

    await userEvent.click(screen.getByRole('tab', { name: 'Projetos' }))
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/perfil\/julio$/)
  })

  it('opens the tab from the URL', async () => {
    renderProfile('/perfil/julio?aba=compartilhados')
    expect(await screen.findByRole('tab', { name: 'Compartilhados' })).toHaveAttribute('aria-selected', 'true')
    expect(listPosts).toHaveBeenCalledWith({ sharedBy: 'u1', page: 1, pageSize: 12 })
  })

  it('shows an empty message for each tab', async () => {
    vi.mocked(listPosts).mockResolvedValue(page([]))
    renderProfile('/perfil/julio?aba=aprovados')
    expect(await screen.findByText('@julio ainda não curtiu nenhum projeto.')).toBeInTheDocument()
  })

  it('shows an empty message in the first person for the owner', async () => {
    vi.mocked(listPosts).mockResolvedValue(page([]))
    renderProfile('/perfil/julio', ownerSession)
    expect(await screen.findByText('Você ainda não publicou nenhum projeto.')).toBeInTheDocument()
  })

  it('loads more posts', async () => {
    vi.mocked(listPosts)
      .mockResolvedValueOnce(page([makeSummary({ id: 'p1', title: 'Primeiro' })], 2))
      .mockResolvedValueOnce(page([makeSummary({ id: 'p2', title: 'Segundo' })], 2, 2))
    renderProfile()
    await userEvent.click(await screen.findByRole('button', { name: 'Carregar mais' }))
    expect(await screen.findByRole('heading', { level: 2, name: 'Segundo' })).toBeInTheDocument()
    expect(listPosts).toHaveBeenLastCalledWith({ authorId: 'u1', page: 2, pageSize: 12 })
    expect(screen.queryByRole('button', { name: 'Carregar mais' })).not.toBeInTheDocument()
  })

  it('shows "Perfil não encontrado" for an unknown handle', async () => {
    vi.mocked(getProfile).mockRejectedValue(httpError(404, { title: 'Perfil não encontrado' }))
    renderProfile('/perfil/ninguem')
    expect(await screen.findByRole('heading', { level: 1, name: 'Perfil não encontrado' })).toBeInTheDocument()
    expect(screen.getByText('Não existe ninguém com o @ninguem. Confira o link.')).toBeInTheDocument()
    expect(listPosts).not.toHaveBeenCalled()
  })

  it('shows an error with retry when the profile fails to load', async () => {
    vi.mocked(getProfile).mockRejectedValueOnce(httpError(500, { title: 'Erro interno' }))
    renderProfile()
    expect(await screen.findByRole('alert')).toHaveTextContent('Erro interno')
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Julio Oliveira' })).toBeInTheDocument()
  })

  it('shows the like action for logged users', async () => {
    setToken('jwt', false)
    renderProfile()
    expect(await screen.findByRole('button', { name: 'Curtir: 2' })).toBeInTheDocument()
  })
})
