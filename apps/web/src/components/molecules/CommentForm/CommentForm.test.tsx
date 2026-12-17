import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { CommentForm } from './CommentForm'

describe('CommentForm', () => {
  it('submits the trimmed text and clears the field', async () => {
    const onSubmit = vi.fn()
    render(<CommentForm label="Escreva um comentário" onSubmit={onSubmit} />)
    const field = screen.getByRole('textbox', { name: 'Escreva um comentário' })
    await userEvent.type(field, '  Muito bom!  ')
    await userEvent.click(screen.getByRole('button', { name: 'Comentar' }))
    expect(onSubmit).toHaveBeenCalledWith('Muito bom!')
    expect(field).toHaveValue('')
  })

  it('keeps the text when onSubmit returns false', async () => {
    render(<CommentForm label="Comentário" onSubmit={async () => false} />)
    await userEvent.type(screen.getByRole('textbox'), 'Oi')
    await userEvent.click(screen.getByRole('button', { name: 'Comentar' }))
    expect(screen.getByRole('textbox')).toHaveValue('Oi')
  })

  it('validates an empty comment without calling onSubmit', async () => {
    const onSubmit = vi.fn()
    render(<CommentForm label="Comentário" onSubmit={onSubmit} />)
    await userEvent.type(screen.getByRole('textbox'), '   ')
    await userEvent.click(screen.getByRole('button', { name: 'Comentar' }))
    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('Escreva um comentário antes de enviar.')
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true')
  })

  it('shows the server error', () => {
    render(<CommentForm label="Comentário" onSubmit={() => {}} error="Falha ao enviar." />)
    expect(screen.getByRole('textbox')).toHaveAccessibleDescription('Falha ao enviar.')
  })

  it('disables the submit button while submitting and ignores submits', async () => {
    const onSubmit = vi.fn()
    render(<CommentForm label="Comentário" onSubmit={onSubmit} submitting />)
    expect(screen.getByRole('button', { name: 'Enviando…' })).toBeDisabled()
  })

  it('renders a cancel button and a custom submit label for replies', async () => {
    const onCancel = vi.fn()
    render(<CommentForm label="Responder" submitLabel="Responder" onSubmit={() => {}} onCancel={onCancel} autoFocus />)
    expect(screen.getByRole('textbox')).toHaveFocus()
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(onCancel).toHaveBeenCalledOnce()
    expect(screen.getByRole('button', { name: 'Responder' })).toHaveAttribute('type', 'submit')
  })

  it('forwards the textarea ref', () => {
    const ref = createRef<HTMLTextAreaElement>()
    render(<CommentForm label="Comentário" onSubmit={() => {}} textareaRef={ref} />)
    expect(ref.current).toBe(screen.getByRole('textbox'))
  })
})
