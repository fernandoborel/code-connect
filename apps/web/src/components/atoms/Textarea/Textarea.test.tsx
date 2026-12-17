import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Textarea } from './Textarea'

describe('Textarea', () => {
  it('renders with the input tone and 5 rows by default', () => {
    render(<Textarea aria-label="Descrição" />)
    const field = screen.getByRole('textbox', { name: 'Descrição' })
    expect(field).toHaveClass('bg-input')
    expect(field).toHaveAttribute('rows', '5')
    expect(field).not.toHaveAttribute('aria-invalid')
  })

  it('renders the light tone', () => {
    render(<Textarea aria-label="Comentário" tone="light" rows={3} />)
    const field = screen.getByRole('textbox')
    expect(field).toHaveClass('bg-offwhite')
    expect(field).toHaveAttribute('rows', '3')
  })

  it('marks the field invalid', () => {
    render(<Textarea aria-label="Descrição" invalid />)
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('textbox')).toHaveClass('ring-danger')
  })

  it('accepts typing', async () => {
    render(<Textarea aria-label="Descrição" />)
    await userEvent.type(screen.getByRole('textbox'), 'Olá')
    expect(screen.getByRole('textbox')).toHaveValue('Olá')
  })
})
