import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearToken, getToken, login, registerUser } from '../../../api'
import { httpError } from '../../../api/testAdapter'
import { RegisterPage } from './RegisterPage'

vi.mock('../../../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../api')>()),
  login: vi.fn(),
  registerUser: vi.fn(),
}))

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/cadastro']}>
      <Routes>
        <Route path="/cadastro" element={<RegisterPage />} />
        <Route path="/" element={<p>Página inicial</p>} />
        <Route path="/login" element={<p>Página de login</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

async function fillAndSubmit() {
  await userEvent.type(screen.getByLabelText('Nome'), 'Ana Souza')
  await userEvent.type(screen.getByLabelText('Email'), 'ana@email.com')
  await userEvent.type(screen.getByLabelText('Senha'), 'segredo123')
  await userEvent.click(screen.getByRole('button', { name: 'Cadastrar' }))
}

describe('RegisterPage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.mocked(login).mockReset()
    vi.mocked(registerUser).mockReset()
    clearToken()
  })

  it('renders the full register screen', () => {
    renderPage()
    expect(screen.getByRole('img', { name: /Pessoa de óculos/ })).toHaveAttribute(
      'src',
      '/banner-cadastro.png',
    )
    expect(screen.getByRole('img', { name: 'Code Connect' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Cadastro' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Olá! Preencha seus dados.' })).toBeInTheDocument()
    expect(screen.getByLabelText('Nome')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByLabelText('Senha')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cadastrar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Entrar com Github' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Entrar com Gmail' })).toBeInTheDocument()
    const loginLink = screen.getByRole('link', { name: 'Faça seu login!' })
    expect(loginLink).toHaveAttribute('href', '/login')
    expect(loginLink.querySelector('svg')).toHaveAttribute('data-icon', 'login')
  })

  it('registers, logs in automatically and goes to the feed', async () => {
    vi.mocked(registerUser).mockResolvedValue()
    vi.mocked(login).mockResolvedValue({ accessToken: 'jwt', tokenType: 'Bearer', expiresIn: 3600 })
    renderPage()
    await fillAndSubmit()
    expect(registerUser).toHaveBeenCalledWith({
      name: 'Ana Souza',
      email: 'ana@email.com',
      password: 'segredo123',
    })
    expect(login).toHaveBeenCalledWith({ email: 'ana@email.com', password: 'segredo123' })
    expect(await screen.findByText('Página inicial')).toBeInTheDocument()
    expect(sessionStorage.getItem('code-connect.accessToken')).toBe('jwt')
  })

  it('flags the email when it is already registered', async () => {
    vi.mocked(registerUser).mockRejectedValue(httpError(409, { title: 'Conflito' }))
    renderPage()
    await fillAndSubmit()
    expect(await screen.findByText('Este email já está cadastrado.')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
    expect(login).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Cadastrar' })).toBeEnabled()
  })

  it('shows field errors from a validation problem', async () => {
    vi.mocked(registerUser).mockRejectedValue(
      httpError(400, { title: 'Validation', errors: { password: ['Senha fraca.'] } }),
    )
    renderPage()
    await fillAndSubmit()
    expect(await screen.findByText('Senha fraca.')).toBeInTheDocument()
  })

  it('shows a general message on unexpected errors', async () => {
    vi.mocked(registerUser).mockRejectedValue(httpError(500))
    renderPage()
    await fillAndSubmit()
    expect(await screen.findByRole('alert')).toHaveTextContent('Ocorreu um erro inesperado')
  })

  it('sends the user to the login page if the automatic login fails', async () => {
    vi.mocked(registerUser).mockResolvedValue()
    vi.mocked(login).mockRejectedValue(httpError(500))
    renderPage()
    await fillAndSubmit()
    expect(await screen.findByText('Página de login')).toBeInTheDocument()
    expect(getToken()).toBeNull()
  })

  it('handles social login actions', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {})
    renderPage()
    await userEvent.click(screen.getByRole('button', { name: 'Entrar com Gmail' }))
    expect(info).toHaveBeenCalledWith('social login', 'gmail')
  })

  it('sets a page-specific title and meta description', () => {
    renderPage()
    expect(document.title).toBe('Cadastro | Code Connect')
    expect(document.querySelector('meta[name="description"]')).toHaveAttribute(
      'content',
      expect.stringContaining('Crie sua conta'),
    )
  })

  it('serves the banner in modern formats with responsive sizes', () => {
    const { container } = renderPage()
    const types = [...container.querySelectorAll('picture > source')].map((s) => s.getAttribute('type'))
    expect(types).toEqual(['image/avif', 'image/webp'])
  })
})
