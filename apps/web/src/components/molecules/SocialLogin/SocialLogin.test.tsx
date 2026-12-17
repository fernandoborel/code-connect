import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SocialLogin } from './SocialLogin'

const providers = [
  { id: 'github', name: 'Github', label: 'Entrar com Github', iconSrc: '/github.svg', iconWidth: 33, iconHeight: 32 },
  { id: 'gmail', name: 'Gmail', label: 'Entrar com Gmail', iconSrc: '/gmail.svg', iconWidth: 28, iconHeight: 28 },
]

describe('SocialLogin', () => {
  it('renders the default divider title and one button per provider', () => {
    render(<SocialLogin providers={providers} onSelect={() => {}} />)
    expect(screen.getByRole('separator', { name: 'ou entre com outras contas' })).toBeInTheDocument()
    expect(screen.getAllByRole('button')).toHaveLength(2)
  })

  it('accepts a custom title', () => {
    render(<SocialLogin providers={providers} onSelect={() => {}} title="ou cadastre-se com" />)
    expect(screen.getByText('ou cadastre-se com')).toBeInTheDocument()
  })

  it('calls onSelect with the provider id', async () => {
    const onSelect = vi.fn()
    render(<SocialLogin providers={providers} onSelect={onSelect} />)
    await userEvent.click(screen.getByRole('button', { name: 'Entrar com Gmail' }))
    expect(onSelect).toHaveBeenCalledWith('gmail')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar com Github' }))
    expect(onSelect).toHaveBeenLastCalledWith('github')
  })
})
