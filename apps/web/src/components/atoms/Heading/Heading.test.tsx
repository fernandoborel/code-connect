import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Heading } from './Heading'

describe('Heading', () => {
  it('renders an h1 by default', () => {
    render(<Heading>Login</Heading>)
    expect(screen.getByRole('heading', { level: 1, name: 'Login' })).toHaveClass('font-semibold', 'text-2xl/normal', 'lg:text-3xl/normal')
  })

  it('renders an h2 when level is 2', () => {
    render(<Heading level={2}>Boas-vindas! Faça seu login.</Heading>)
    expect(screen.getByRole('heading', { level: 2 })).toHaveClass('text-xl/normal')
  })

  it('merges custom classes', () => {
    render(<Heading className="mb-4">Login</Heading>)
    expect(screen.getByRole('heading')).toHaveClass('mb-4')
  })
})
