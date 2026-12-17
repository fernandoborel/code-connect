import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ProfileForm } from './ProfileForm'
import type { ProfileFormProps } from './ProfileForm'

const initial = { name: 'Julio', handle: 'julio', bio: 'Dev front-end.', avatarUrl: '/media/seed/avatar-julio.png' }

function renderForm(props: Partial<ProfileFormProps> = {}) {
  const onSubmit = vi.fn()
  const onDiscard = vi.fn()
  const utils = render(<ProfileForm initial={initial} onSubmit={onSubmit} onDiscard={onDiscard} {...props} />)
  return { ...utils, onSubmit, onDiscard }
}

const fileInput = (container: HTMLElement) => container.querySelector<HTMLInputElement>('input[type="file"]')!

describe('ProfileForm', () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:foto')
    URL.revokeObjectURL = vi.fn()
  })
  afterEach(() => vi.restoreAllMocks())

  it('starts with the current profile', () => {
    const { container } = renderForm()
    expect(screen.getByRole('form', { name: 'Editar perfil' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Nome' })).toHaveValue('Julio')
    expect(screen.getByRole('textbox', { name: '@handle' })).toHaveValue('julio')
    expect(screen.getByRole('textbox', { name: 'Bio' })).toHaveValue('Dev front-end.')
    expect(screen.getByText('14/300')).toBeInTheDocument()
    expect(container.querySelector('img')).toHaveAttribute('src', '/media/seed/avatar-julio.png')
    expect(screen.getByRole('button', { name: 'Trocar foto' })).toBeInTheDocument()
  })

  it('submits the trimmed values with the handle normalized', async () => {
    const { onSubmit } = renderForm()
    const handle = screen.getByRole('textbox', { name: '@handle' })
    await userEvent.clear(handle)
    await userEvent.type(handle, ' @Julio.Dev ')
    await userEvent.clear(screen.getByRole('textbox', { name: 'Bio' }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Bio' }), '  Nova bio  ')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(onSubmit).toHaveBeenCalledWith({
      name: 'Julio',
      handle: 'julio.dev',
      bio: 'Nova bio',
      avatar: null,
      removeAvatar: false,
    })
  })

  it('validates name and handle locally', async () => {
    const { onSubmit } = renderForm()
    await userEvent.clear(screen.getByRole('textbox', { name: 'Nome' }))
    await userEvent.clear(screen.getByRole('textbox', { name: '@handle' }))
    await userEvent.type(screen.getByRole('textbox', { name: '@handle' }), 'a b')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByRole('textbox', { name: 'Nome' })).toHaveAccessibleDescription('Informe o seu nome.')
    expect(screen.getByRole('textbox', { name: '@handle' })).toHaveAccessibleDescription(
      'Use de 3 a 30 caracteres: letras, números, ponto ou sublinhado.',
    )
  })

  it('sends a new photo with preview', async () => {
    const { container, onSubmit } = renderForm()
    const file = new File(['img'], 'eu.png', { type: 'image/png' })
    await userEvent.upload(fileInput(container), file)
    expect(container.querySelector('img')).toHaveAttribute('src', 'blob:foto')
    expect(screen.getByRole('button', { name: 'Descartar foto eu.png' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ avatar: file, removeAvatar: false }))
  })

  it('removes the current photo, and can undo', async () => {
    const { container, onSubmit } = renderForm()
    await userEvent.click(screen.getByRole('button', { name: 'Remover foto' }))
    expect(container.querySelector('img')).toBeNull()
    expect(screen.getByTestId('avatar-initials')).toHaveTextContent('JU')
    await userEvent.click(screen.getByRole('button', { name: 'Desfazer' }))
    expect(container.querySelector('img')).toHaveAttribute('src', '/media/seed/avatar-julio.png')
    await userEvent.click(screen.getByRole('button', { name: 'Remover foto' }))
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ avatar: null, removeAvatar: true }))
  })

  it('offers "Carregar foto" when there is no photo', () => {
    renderForm({ initial: { ...initial, avatarUrl: null } })
    expect(screen.getByRole('button', { name: 'Carregar foto' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Remover foto' })).not.toBeInTheDocument()
  })

  it('discards', async () => {
    const { onDiscard } = renderForm()
    await userEvent.click(screen.getByRole('button', { name: 'Descartar' }))
    expect(onDiscard).toHaveBeenCalledOnce()
  })

  it('shows server errors and the submitting state', () => {
    renderForm({
      submitting: true,
      serverError: 'Não foi possível salvar.',
      fieldErrors: { handle: 'Este @handle já está em uso.', avatar: 'Imagem inválida.' },
    })
    expect(screen.getByRole('button', { name: 'Salvando…' })).toBeDisabled()
    expect(screen.getByText('Não foi possível salvar.')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: '@handle' })).toHaveAccessibleDescription('Este @handle já está em uso.')
    expect(screen.getByRole('button', { name: 'Trocar foto' })).toHaveAccessibleDescription('Imagem inválida.')
  })
})
