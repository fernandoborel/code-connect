import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SocialButton } from './SocialButton'

const github = {
  iconSrc: '/github.svg',
  iconWidth: 33,
  iconHeight: 32,
  name: 'Github',
  label: 'Entrar com Github',
}

describe('SocialButton', () => {
  it('renders an accessible button with the provider icon and visible name', () => {
    const { container } = render(<SocialButton {...github} />)
    const button = screen.getByRole('button', { name: 'Entrar com Github' })
    expect(button).toHaveAttribute('type', 'button')
    expect(button).toHaveTextContent('Github')
    const img = container.querySelector('img')
    expect(img).toHaveAttribute('src', '/github.svg')
    expect(img).toHaveAttribute('alt', '')
  })

  it('sets the intrinsic icon size to avoid layout shift', () => {
    const { container } = render(<SocialButton {...github} />)
    const img = container.querySelector('img')
    expect(img).toHaveAttribute('width', '33')
    expect(img).toHaveAttribute('height', '32')
  })

  it('accepts a custom type', () => {
    render(<SocialButton {...github} type="submit" />)
    expect(screen.getByRole('button')).toHaveAttribute('type', 'submit')
  })

  it('calls onClick when clicked', async () => {
    const onClick = vi.fn()
    render(<SocialButton {...github} onClick={onClick} />)
    await userEvent.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledOnce()
  })
})
