import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Label } from './Label'

describe('Label', () => {
  it('renders its text and associates with a control', () => {
    render(
      <>
        <Label htmlFor="email">Email ou usuário</Label>
        <input id="email" />
      </>,
    )
    expect(screen.getByLabelText('Email ou usuário')).toHaveAttribute('id', 'email')
  })

  it('merges custom classes', () => {
    render(<Label className="mb-2">Senha</Label>)
    expect(screen.getByText('Senha')).toHaveClass('mb-2', 'text-offwhite')
  })
})
