import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import { clearToken, setToken } from '../../../api'
import { AboutPage } from './AboutPage'

function renderAbout() {
  return render(
    <MemoryRouter initialEntries={['/sobre']}>
      <AboutPage />
    </MemoryRouter>,
  )
}

describe('AboutPage', () => {
  afterEach(() => {
    clearToken()
  })

  it('renders the welcome, the mission and the call to join', () => {
    renderAbout()
    expect(screen.getByRole('heading', { level: 1, name: 'Bem-Vindo ao CodeConnect!' })).toBeInTheDocument()
    expect(screen.getByText('Onde a comunidade e o código se unem!')).toBeInTheDocument()
    expect(screen.getByText(/No coração da revolução digital está a colaboração/)).toBeInTheDocument()

    const mission = screen.getByRole('region', { name: 'Nossa Missão' })
    expect(within(mission).getByText(/a colaboração é a essência da inovação/)).toBeInTheDocument()

    const join = screen.getByRole('region', { name: 'Junte-se a Nós!' })
    expect(within(join).getByText(/Junte-se à nossa comunidade vibrante/)).toBeInTheDocument()

    expect(
      screen.getByText('Juntos, vamos transformar ideias em inovações e moldar o futuro digital.'),
    ).toBeInTheDocument()
  })

  it('marks "Sobre nós" as the current page in the menu, with "Login" without a session', () => {
    renderAbout()
    const nav = screen.getByRole('navigation', { name: 'Menu principal' })
    expect(within(nav).getByRole('link', { name: 'Sobre nós' })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('link', { name: 'Login' })).toHaveAttribute('href', '/login')
  })

  it('shows "Sair" in the menu with a session', () => {
    setToken('jwt', false)
    renderAbout()
    expect(screen.getByRole('button', { name: 'Sair' })).toBeInTheDocument()
  })

  it('uses the decorative images with modern formats, prioritizing the hero', () => {
    const { container } = renderAbout()
    const images = [...container.querySelectorAll('picture img')]
    expect(images.map((img) => img.getAttribute('src'))).toEqual(['/sobre-hero.png', '/sobre-missao.png'])
    images.forEach((img) => expect(img).toHaveAttribute('alt', ''))
    expect(images[0]).toHaveAttribute('loading', 'eager')
    expect(images[1]).toHaveAttribute('loading', 'lazy')

    const heroSources = [...container.querySelectorAll('picture')[0].querySelectorAll('source')]
    expect(heroSources.map((s) => s.getAttribute('srcset'))).toEqual([
      '/sobre-hero-640.avif 640w, /sobre-hero-1024.avif 1024w',
      '/sobre-hero-640.webp 640w, /sobre-hero-1024.webp 1024w',
    ])

    const symbols = [...container.querySelectorAll('[aria-hidden="true"] img')].map((img) => img.getAttribute('src'))
    expect(symbols).toEqual(['/symbol/symbol-highlight-1.svg', '/symbol/symbol-highlight-2.svg'])
  })
})
