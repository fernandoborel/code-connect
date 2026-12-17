import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PostForm } from './PostForm'
import type { PostFormProps } from './PostForm'

function renderForm(props: Partial<PostFormProps> = {}) {
  const onSubmit = vi.fn()
  const onDiscard = vi.fn()
  const utils = render(<PostForm onSubmit={onSubmit} onDiscard={onDiscard} {...props} />)
  return { ...utils, onSubmit, onDiscard }
}

function fileInput(container: HTMLElement) {
  return container.querySelector<HTMLInputElement>('input[type="file"]')!
}

describe('PostForm', () => {
  beforeEach(() => {
    let n = 0
    URL.createObjectURL = vi.fn(() => `blob:preview-${++n}`)
    URL.revokeObjectURL = vi.fn()
  })
  afterEach(() => vi.restoreAllMocks())

  it('renders the "Novo projeto" form with the image placeholder and all fields', () => {
    renderForm()
    expect(screen.getByRole('form', { name: 'Novo projeto' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Novo projeto' })).toBeInTheDocument()
    expect(screen.getByTestId('thumbnail-placeholder')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Carregar imagem' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Nome do projeto' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Descrição' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Código (opcional)' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Tags' })).toHaveAccessibleDescription(
      'Pressione Enter para adicionar (até 5).',
    )
  })

  it('validates the required fields', async () => {
    const { onSubmit } = renderForm()
    await userEvent.click(screen.getByRole('button', { name: 'Publicar' }))
    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByRole('textbox', { name: 'Nome do projeto' })).toHaveAccessibleDescription(
      'Informe o nome do projeto.',
    )
    expect(screen.getByRole('textbox', { name: 'Descrição' })).toHaveAccessibleDescription('Descreva o projeto.')
    expect(screen.getByRole('textbox', { name: 'Tags' })).toHaveAccessibleDescription('Adicione pelo menos uma tag.')
  })

  it('adds tags with Enter or comma, ignores duplicates and removes them', async () => {
    renderForm()
    const tags = screen.getByRole('textbox', { name: 'Tags' })
    await userEvent.type(tags, 'React{Enter}CSS,react{Enter}')
    const list = screen.getByRole('list', { name: 'Tags adicionadas' })
    expect(within(list).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['React', 'CSS'])
    await userEvent.click(screen.getByRole('button', { name: 'Remover tag React' }))
    expect(within(list).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['CSS'])
    await userEvent.type(tags, '{Backspace}')
    expect(screen.queryByRole('list', { name: 'Tags adicionadas' })).not.toBeInTheDocument()
  })

  it('limits the number of tags', async () => {
    renderForm()
    await userEvent.type(screen.getByRole('textbox', { name: 'Tags' }), 'a{Enter}b{Enter}c{Enter}d{Enter}e{Enter}f{Enter}')
    expect(within(screen.getByRole('list', { name: 'Tags adicionadas' })).getAllByRole('listitem')).toHaveLength(5)
    expect(screen.getByRole('alert')).toHaveTextContent('Use no máximo 5 tags.')
  })

  it('uploads an image with preview, and can remove it', async () => {
    const { container } = renderForm()
    const file = new File(['img'], 'projeto.png', { type: 'image/png' })
    await userEvent.upload(fileInput(container), file)
    expect(screen.getByRole('img', { name: 'Pré-visualização de projeto.png' })).toHaveAttribute('src', 'blob:preview-1')
    expect(screen.getByText('projeto.png')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Trocar imagem' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Remover imagem projeto.png' }))
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview-1')
    expect(screen.getByTestId('thumbnail-placeholder')).toBeInTheDocument()
  })

  it('rejects files that are not images or are too big', async () => {
    const { container } = renderForm()
    await userEvent.upload(fileInput(container), new File(['x'], 'nota.txt', { type: 'text/plain' }), {
      applyAccept: false,
    })
    expect(screen.getByRole('alert')).toHaveTextContent('Escolha uma imagem PNG, JPEG ou WebP de até 2 MB.')
    const big = new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'grande.png', { type: 'image/png' })
    await userEvent.upload(fileInput(container), big)
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByTestId('thumbnail-placeholder')).toBeInTheDocument()
  })

  it('opens the file picker from the "Carregar imagem" button', async () => {
    const { container } = renderForm()
    const click = vi.spyOn(fileInput(container), 'click')
    await userEvent.click(screen.getByRole('button', { name: 'Carregar imagem' }))
    expect(click).toHaveBeenCalledOnce()
  })

  it('submits the trimmed values, including a pending tag', async () => {
    const { container, onSubmit } = renderForm()
    const file = new File(['img'], 'projeto.png', { type: 'image/png' })
    await userEvent.upload(fileInput(container), file)
    await userEvent.type(screen.getByRole('textbox', { name: 'Nome do projeto' }), '  React zero to hero  ')
    await userEvent.type(screen.getByRole('textbox', { name: 'Descrição' }), 'Curso completo')
    await userEvent.type(screen.getByRole('textbox', { name: 'Código (opcional)' }), 'const a = 1')
    await userEvent.type(screen.getByRole('textbox', { name: 'Tags' }), 'React{Enter}Front-end')
    await userEvent.click(screen.getByRole('button', { name: 'Publicar' }))
    expect(onSubmit).toHaveBeenCalledWith({
      title: 'React zero to hero',
      description: 'Curso completo',
      code: 'const a = 1',
      tags: ['React', 'Front-end'],
      thumbnail: file,
    })
  })

  it('discards', async () => {
    const { onDiscard } = renderForm()
    await userEvent.click(screen.getByRole('button', { name: 'Descartar' }))
    expect(onDiscard).toHaveBeenCalledOnce()
  })

  it('shows server errors and the submitting state', () => {
    renderForm({
      submitting: true,
      serverError: 'Erro ao publicar.',
      fieldErrors: { title: 'Título muito longo.', thumbnail: 'Imagem inválida.' },
    })
    expect(screen.getByRole('button', { name: 'Publicando…' })).toBeDisabled()
    expect(screen.getByText('Erro ao publicar.')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Nome do projeto' })).toHaveAccessibleDescription('Título muito longo.')
    expect(screen.getByRole('button', { name: 'Carregar imagem' })).toHaveAccessibleDescription('Imagem inválida.')
  })

  it('revokes the preview URL on unmount', async () => {
    const { container, unmount } = renderForm()
    await userEvent.upload(fileInput(container), new File(['img'], 'a.png', { type: 'image/png' }))
    unmount()
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview-1')
  })
})
