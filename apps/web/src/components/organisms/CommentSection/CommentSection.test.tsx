import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { CommentSection } from './CommentSection'
import type { CommentSectionProps, CommentThreadData } from './CommentSection'

const comments: CommentThreadData[] = [
  { id: 'c1', author: { name: 'Marcia', handle: 'marcia' }, body: 'Achei muito bom!', replies: [] },
  {
    id: 'c2',
    author: { name: 'Gabriel Luz', handle: 'gabriel.luz' },
    body: 'Quanto tempo levou?',
    replies: [{ id: 'r1', author: { name: 'Julio', handle: 'julio' }, body: 'Uns 3 dias!' }],
  },
]

function LoginProbe() {
  return <p>login {JSON.stringify(useLocation().state)}</p>
}

function renderSection(props: Partial<CommentSectionProps> = {}) {
  const onSubmit = props.onSubmit ?? vi.fn(async () => {})
  render(
    <MemoryRouter>
      <Routes>
        <Route
          path="/"
          element={<CommentSection comments={comments} authenticated onSubmit={onSubmit} {...props} />}
        />
        <Route path="/login" element={<LoginProbe />} />
      </Routes>
    </MemoryRouter>,
  )
  return { onSubmit }
}

describe('CommentSection', () => {
  it('renders the title and the threads with replies collapsed', () => {
    renderSection()
    const section = screen.getByRole('region', { name: 'Comentários' })
    expect(section).toHaveAttribute('id', 'comentarios')
    expect(screen.getAllByRole('article')).toHaveLength(2)
    expect(screen.queryByText('Uns 3 dias!')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ver respostas (1)' })).toHaveAttribute('aria-expanded', 'false')
  })

  it('expands and collapses the replies', async () => {
    renderSection()
    await userEvent.click(screen.getByRole('button', { name: 'Ver respostas (1)' }))
    expect(screen.getByRole('list', { name: 'Respostas a @gabriel.luz' })).toHaveTextContent('Uns 3 dias!')
    await userEvent.click(screen.getByRole('button', { name: 'Ocultar respostas' }))
    expect(screen.queryByText('Uns 3 dias!')).not.toBeInTheDocument()
  })

  it('posts a new comment', async () => {
    const { onSubmit } = renderSection()
    await userEvent.type(screen.getByRole('textbox', { name: 'Escreva um comentário' }), 'Show!')
    await userEvent.click(screen.getByRole('button', { name: 'Comentar' }))
    expect(onSubmit).toHaveBeenCalledWith('Show!', undefined)
    expect(screen.getByRole('textbox', { name: 'Escreva um comentário' })).toHaveValue('')
  })

  it('shows the error returned by onSubmit and keeps the text', async () => {
    renderSection({ onSubmit: async () => 'Não foi possível comentar.' })
    await userEvent.type(screen.getByRole('textbox', { name: 'Escreva um comentário' }), 'Show!')
    await userEvent.click(screen.getByRole('button', { name: 'Comentar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível comentar.')
    expect(screen.getByRole('textbox', { name: 'Escreva um comentário' })).toHaveValue('Show!')
  })

  it('replies to a thread (also from a reply), then expands it and closes the form', async () => {
    const { onSubmit } = renderSection()
    await userEvent.click(screen.getByRole('button', { name: 'Ver respostas (1)' }))
    const replies = screen.getByRole('list', { name: 'Respostas a @gabriel.luz' })
    await userEvent.click(within(replies).getByRole('button', { name: 'Responder' }))
    const field = screen.getByRole('textbox', { name: 'Responder @gabriel.luz' })
    expect(field).toHaveFocus()
    await userEvent.type(field, 'Que rápido!')
    const submit = screen.getAllByRole('button', { name: 'Responder' }).find((b) => b.getAttribute('type') === 'submit')
    await userEvent.click(submit!)
    expect(onSubmit).toHaveBeenCalledWith('Que rápido!', 'c2')
    expect(screen.queryByRole('textbox', { name: 'Responder @gabriel.luz' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ocultar respostas' })).toBeInTheDocument()
  })

  it('cancels a reply', async () => {
    renderSection()
    await userEvent.click(screen.getAllByRole('button', { name: 'Responder' })[0])
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('textbox', { name: 'Responder @marcia' })).not.toBeInTheDocument()
  })

  it('invites anonymous users to log in instead of showing forms', async () => {
    renderSection({ authenticated: false, loginState: { from: '/posts/p1' } })
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Responder' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('link', { name: 'Entre para comentar' }))
    expect(screen.getByText('login {"from":"/posts/p1"}')).toBeInTheDocument()
  })

  it('shows loading, error and empty states', () => {
    const { unmount } = render(
      <MemoryRouter>
        <CommentSection comments={[]} authenticated={false} onSubmit={vi.fn()} loading />
      </MemoryRouter>,
    )
    expect(screen.getByText('Carregando comentários…')).toBeInTheDocument()
    unmount()
    const { unmount: unmount2 } = render(
      <MemoryRouter>
        <CommentSection comments={[]} authenticated={false} onSubmit={vi.fn()} loadError="Falhou." />
      </MemoryRouter>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Falhou.')
    unmount2()
    render(
      <MemoryRouter>
        <CommentSection comments={[]} authenticated={false} onSubmit={vi.fn()} />
      </MemoryRouter>,
    )
    expect(screen.getByText('Nenhum comentário ainda. Que tal começar a conversa?')).toBeInTheDocument()
  })

  it('loads more comments', async () => {
    const onLoadMore = vi.fn()
    renderSection({ hasMore: true, onLoadMore })
    await userEvent.click(screen.getByRole('button', { name: 'Carregar mais comentários' }))
    expect(onLoadMore).toHaveBeenCalledOnce()
  })

  it('exposes the new comment field through formRef', () => {
    const formRef = createRef<HTMLTextAreaElement>()
    renderSection({ formRef })
    expect(formRef.current).toBe(screen.getByRole('textbox', { name: 'Escreva um comentário' }))
  })
})
