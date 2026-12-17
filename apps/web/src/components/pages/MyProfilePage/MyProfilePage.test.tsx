import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { describe, expect, it } from 'vitest'
import { SessionContext } from '../../../session/SessionContext'
import type { Session } from '../../../session/SessionContext'
import { makeUser } from '../testData'
import { MyProfilePage } from './MyProfilePage'

function LocationProbe() {
  const location = useLocation()
  return <p>{`em ${location.pathname} ${JSON.stringify(location.state)}`}</p>
}

function renderAt(session: Session) {
  render(
    <SessionContext value={session}>
      <MemoryRouter initialEntries={['/perfil']}>
        <Routes>
          <Route path="/perfil" element={<MyProfilePage />} />
          <Route path="*" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>
    </SessionContext>,
  )
}

const base: Session = { authenticated: true, user: null, refresh: () => {}, logout: () => {} }

describe('MyProfilePage', () => {
  it('redirects to the profile of the logged user', () => {
    renderAt({ ...base, user: makeUser({ handle: 'julio.dev' }) })
    expect(screen.getByText('em /perfil/julio.dev null')).toBeInTheDocument()
  })

  it('sends anonymous users to the login, coming back afterwards', () => {
    renderAt({ ...base, authenticated: false })
    expect(screen.getByText('em /login {"from":"/perfil"}')).toBeInTheDocument()
  })

  it('shows an error instead of /perfil/undefined when the user has no handle', () => {
    // API desatualizada: `/users/me` sem `handle`.
    renderAt({ ...base, user: { ...makeUser(), handle: undefined as unknown as string } })
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível abrir seu perfil agora.')
    expect(screen.queryByText(/em \/perfil\/undefined/)).not.toBeInTheDocument()
  })

  it('waits while the user is loading', () => {
    renderAt(base)
    expect(screen.getByText('Carregando perfil…')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Perfil' })).toHaveAttribute('aria-current', 'page')
  })
})
