import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { TextareaField } from './TextareaField'

describe('TextareaField', () => {
  it('associates the label with the textarea', () => {
    render(<TextareaField label="Descrição" name="description" />)
    const field = screen.getByRole('textbox', { name: 'Descrição' })
    expect(field.tagName).toBe('TEXTAREA')
    expect(field).not.toHaveAttribute('aria-describedby')
  })

  it('shows the error and links it to the field', () => {
    render(<TextareaField label="Descrição" error="Descreva o projeto." />)
    const field = screen.getByRole('textbox', { name: 'Descrição' })
    expect(field).toHaveAttribute('aria-invalid', 'true')
    expect(field).toHaveAccessibleDescription('Descreva o projeto.')
    expect(screen.getByRole('alert')).toHaveTextContent('Descreva o projeto.')
  })

  it('uses the given id', () => {
    render(<TextareaField label="Código" id="code" />)
    expect(screen.getByRole('textbox', { name: 'Código' })).toHaveAttribute('id', 'code')
  })
})
