import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { ProfileHeader } from './ProfileHeader'
import type { ProfileHeaderData, ProfileHeaderProps } from './ProfileHeader'

const profile: ProfileHeaderData = {
  name: 'Júlio Oliveira',
  handle: 'julio',
  bio: 'Dev front-end apaixonado por acessibilidade.',
  avatarUrl: '/media/seed/avatar-julio.png',
  postsCount: 3,
  connectionsCount: 25,
}

function renderHeader(props: Partial<ProfileHeaderProps> = {}) {
  return render(
    <MemoryRouter>
      <ProfileHeader profile={profile} isOwner={false} {...props} />
    </MemoryRouter>,
  )
}

describe('ProfileHeader', () => {
  it('renders photo, handle, name as the page heading, bio and counters', () => {
    const { container } = renderHeader()
    expect(container.querySelector('img')).toHaveAttribute('src', '/media/seed/avatar-julio.png')
    expect(screen.getByText('@julio')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Júlio Oliveira' })).toHaveClass('text-primary')
    expect(screen.getByText(profile.bio!)).toBeInTheDocument()
    expect(screen.getByText('Projetos')).toBeInTheDocument()
    expect(screen.getByText('25')).toBeInTheDocument()
    expect(container.querySelector('hr')).toBeInTheDocument()
  })

  it('shows a disabled "Seguir" button for visitors', () => {
    renderHeader()
    const follow = screen.getByRole('button', { name: /Seguir/ })
    expect(follow).toBeDisabled()
    expect(follow).toHaveAttribute('title', 'Em breve')
    expect(screen.queryByRole('link', { name: 'Editar perfil' })).not.toBeInTheDocument()
  })

  it('shows "Editar perfil" for the owner', () => {
    renderHeader({ isOwner: true })
    expect(screen.getByRole('link', { name: 'Editar perfil' })).toHaveAttribute('href', '/perfil/editar')
    expect(screen.queryByRole('button', { name: /Seguir/ })).not.toBeInTheDocument()
  })

  it('falls back to initials and hides the empty bio', () => {
    const { container } = renderHeader({ profile: { ...profile, avatarUrl: null, bio: null } })
    expect(container.querySelector('img')).toBeNull()
    expect(screen.getByTestId('avatar-initials')).toHaveTextContent('JO')
    expect(container.querySelector('p.whitespace-pre-line')).toBeNull()
  })
})
