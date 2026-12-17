import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { removeAvatar, updateProfile, uploadAvatar } from '../../../api'
import { httpError } from '../../../api/testAdapter'
import { SessionContext } from '../../../session/SessionContext'
import type { Session } from '../../../session/SessionContext'
import { makeProfile, makeUser } from '../testData'
import { EditProfilePage } from './EditProfilePage'

vi.mock('../../../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../api')>()),
  updateProfile: vi.fn(),
  uploadAvatar: vi.fn(),
  removeAvatar: vi.fn(),
}))

function LocationProbe() {
  const location = useLocation()
  return <p>{`em ${location.pathname} ${JSON.stringify(location.state)}`}</p>
}

function renderPage(overrides: Partial<Session> = {}) {
  const session: Session = {
    authenticated: true,
    user: makeUser({ name: 'Julio', handle: 'julio', bio: 'Dev.', avatarUrl: '/media/seed/avatar-julio.png' }),
    refresh: vi.fn(),
    logout: vi.fn(),
    ...overrides,
  }
  const utils = render(
    <SessionContext value={session}>
      <MemoryRouter initialEntries={['/perfil/editar']}>
        <Routes>
          <Route path="/perfil/editar" element={<EditProfilePage />} />
          <Route path="*" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>
    </SessionContext>,
  )
  return { ...utils, session }
}

describe('EditProfilePage', () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:foto')
    URL.revokeObjectURL = vi.fn()
    vi.mocked(updateProfile).mockResolvedValue(makeProfile({ handle: 'julio.dev' }))
  })

  afterEach(() => {
    vi.mocked(updateProfile).mockReset()
    vi.mocked(uploadAvatar).mockReset()
    vi.mocked(removeAvatar).mockReset()
  })

  it('redirects to the login without a session', () => {
    renderPage({ authenticated: false, user: null })
    expect(screen.getByText('em /login {"from":"/perfil/editar"}')).toBeInTheDocument()
  })

  it('waits for the user before showing the form', () => {
    renderPage({ user: null })
    expect(screen.getByText('Carregando perfil…')).toBeInTheDocument()
    expect(screen.queryByRole('form')).not.toBeInTheDocument()
  })

  it('saves the profile, refreshes the session and opens the profile with the new handle', async () => {
    const { session } = renderPage()
    const handle = screen.getByRole('textbox', { name: '@handle' })
    await userEvent.clear(handle)
    await userEvent.type(handle, 'julio.dev')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(updateProfile).toHaveBeenCalledWith({ name: 'Julio', handle: 'julio.dev', bio: 'Dev.' })
    expect(uploadAvatar).not.toHaveBeenCalled()
    expect(removeAvatar).not.toHaveBeenCalled()
    expect(session.refresh).toHaveBeenCalled()
    expect(await screen.findByText('em /perfil/julio.dev null')).toBeInTheDocument()
  })

  it('uploads a new photo after saving the profile', async () => {
    const { container } = renderPage()
    const file = new File(['img'], 'eu.png', { type: 'image/png' })
    await userEvent.upload(container.querySelector<HTMLInputElement>('input[type="file"]')!, file)
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(uploadAvatar).toHaveBeenCalledWith(file)
  })

  it('removes the photo when asked', async () => {
    renderPage()
    await userEvent.click(screen.getByRole('button', { name: 'Remover foto' }))
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(removeAvatar).toHaveBeenCalledOnce()
  })

  it('shows the 409 on the handle field', async () => {
    vi.mocked(updateProfile).mockRejectedValue(
      httpError(409, { title: 'Handle em uso', errors: { handle: ['Este @handle já está em uso.'] } }),
    )
    renderPage()
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(await screen.findByRole('textbox', { name: '@handle' })).toHaveAccessibleDescription(
      'Este @handle já está em uso.',
    )
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeEnabled()
  })

  it('shows other errors above the buttons', async () => {
    vi.mocked(updateProfile).mockRejectedValue(httpError(500, { title: 'Erro interno' }))
    renderPage()
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(await screen.findByText('Erro interno')).toBeInTheDocument()
  })

  it('refreshes the session on 401', async () => {
    vi.mocked(updateProfile).mockRejectedValue(httpError(401))
    const { session } = renderPage()
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(session.refresh).toHaveBeenCalled()
  })

  it('discards, going back to the profile', async () => {
    renderPage()
    await userEvent.click(screen.getByRole('button', { name: 'Descartar' }))
    expect(screen.getByText('em /perfil/julio null')).toBeInTheDocument()
  })
})
