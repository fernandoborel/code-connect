import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError } from 'axios'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearToken, getToken, login } from '../../../api'
import { httpError } from '../../../api/testAdapter'
import { LoginPage } from './LoginPage'

vi.mock('../../../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../api')>()),
  login: vi.fn(),
}))

function renderPage(state?: unknown) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: '/login', state }]}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<p>Página inicial</p>} />
        <Route path="/posts/:id" element={<p>Página do post</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

async function fillAndSubmit(email = 'ana@email.com', password = 'segredo123') {
  await userEvent.type(screen.getByLabelText('Email'), email)
  await userEvent.type(screen.getByLabelText('Senha'), password)
  await userEvent.click(screen.getByRole('button', { name: 'Login' }))
}

describe('LoginPage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.mocked(login).mockReset()
    clearToken()
  })

  it('renders the full login screen', () => {
    renderPage()
    expect(screen.getByRole('img', { name: /Pessoa sorrindo/ })).toHaveAttribute(
      'src',
      '/banner-login.png',
    )
    expect(screen.getByRole('img', { name: 'Code Connect' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Login' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Boas-vindas! Faça seu login.' })).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Login' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Entrar com Github' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Entrar com Gmail' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Crie seu cadastro!' })).toHaveAttribute(
      'href',
      '/cadastro',
    )
  })

  it('goes back to the page that asked for the login', async () => {
    vi.mocked(login).mockResolvedValue({ accessToken: 'jwt', tokenType: 'Bearer', expiresIn: 3600 })
    renderPage({ from: '/posts/p1' })
    await fillAndSubmit()
    expect(await screen.findByText('Página do post')).toBeInTheDocument()
  })

  it('ignores external redirect targets', async () => {
    vi.mocked(login).mockResolvedValue({ accessToken: 'jwt', tokenType: 'Bearer', expiresIn: 3600 })
    renderPage({ from: '//evil.example' })
    await fillAndSubmit()
    expect(await screen.findByText('Página inicial')).toBeInTheDocument()
  })

  it('logs in, saves the token and goes to the feed', async () => {
    vi.mocked(login).mockResolvedValue({ accessToken: 'jwt', tokenType: 'Bearer', expiresIn: 3600 })
    renderPage()
    await userEvent.click(screen.getByRole('checkbox', { name: 'Lembrar-me' }))
    await fillAndSubmit()
    expect(login).toHaveBeenCalledWith({ email: 'ana@email.com', password: 'segredo123' })
    expect(await screen.findByText('Página inicial')).toBeInTheDocument()
    expect(localStorage.getItem('code-connect.accessToken')).toBe('jwt')
  })

  it('shows the API message on invalid credentials', async () => {
    vi.mocked(login).mockRejectedValue(
      httpError(401, { title: 'Credenciais inválidas', detail: 'Email ou senha incorretos.' }),
    )
    renderPage()
    await fillAndSubmit()
    expect(await screen.findByRole('alert')).toHaveTextContent('Email ou senha incorretos.')
    expect(screen.getByRole('button', { name: 'Login' })).toBeEnabled()
    expect(getToken()).toBeNull()
  })

  it('shows field errors from a validation problem', async () => {
    vi.mocked(login).mockRejectedValue(
      httpError(400, { title: 'Validation', errors: { email: ['Email inválido.'] } }),
    )
    renderPage()
    await fillAndSubmit()
    expect(await screen.findByText('Email inválido.')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
  })

  it('shows a connection message when the API is unreachable', async () => {
    vi.mocked(login).mockRejectedValue(new AxiosError('Network Error', 'ERR_NETWORK'))
    renderPage()
    await fillAndSubmit()
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível conectar ao servidor')
  })

  it('disables the button while the request is pending', async () => {
    vi.mocked(login).mockReturnValue(new Promise(() => {}))
    renderPage()
    await fillAndSubmit()
    expect(screen.getByRole('button', { name: 'Entrando…' })).toBeDisabled()
  })

  it('handles social login actions', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {})
    renderPage()
    await userEvent.click(screen.getByRole('button', { name: 'Entrar com Github' }))
    expect(info).toHaveBeenCalledWith('social login', 'github')
  })

  it('sets a page-specific title and meta description', () => {
    renderPage()
    expect(document.title).toBe('Login | Code Connect')
    expect(document.querySelector('meta[name="description"]')).toHaveAttribute(
      'content',
      expect.stringContaining('Entre na sua conta'),
    )
  })

  it('serves the banner in modern formats with responsive sizes', () => {
    const { container } = renderPage()
    const types = [...container.querySelectorAll('picture > source')].map((s) => s.getAttribute('type'))
    expect(types).toEqual(['image/avif', 'image/webp'])
  })
})
