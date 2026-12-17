import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AuthLayout, BANNER_SIZES } from './AuthLayout'
import type { AuthBanner } from './AuthLayout'

const banner: AuthBanner = { src: '/banner-login.png', alt: 'Banner', width: 1344, height: 896 }

describe('AuthLayout', () => {
  it('renders banner with logo, title, subtitle, content and footer', () => {
    render(
      <AuthLayout banner={banner} title="Login" subtitle="Boas-vindas!" footer={<p>rodapé</p>}>
        <form aria-label="formulário" />
      </AuthLayout>,
    )
    const img = screen.getByRole('img', { name: 'Banner' })
    expect(img).toHaveAttribute('src', '/banner-login.png')
    expect(img).toHaveClass('object-cover')
    expect(img).not.toHaveAttribute('style')
    expect(screen.getByRole('img', { name: 'Code Connect' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Login' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Boas-vindas!' })).toBeInTheDocument()
    expect(screen.getByRole('form', { name: 'formulário' })).toBeInTheDocument()
    expect(screen.getByText('rodapé')).toBeInTheDocument()
  })

  it('loads the banner as a high-priority image with intrinsic size', () => {
    render(
      <AuthLayout banner={banner} title="Login">
        <p>conteúdo</p>
      </AuthLayout>,
    )
    const img = screen.getByRole('img', { name: 'Banner' })
    expect(img).toHaveAttribute('width', '1344')
    expect(img).toHaveAttribute('height', '896')
    expect(img).toHaveAttribute('fetchpriority', 'high')
    expect(img).toHaveAttribute('loading', 'eager')
  })

  it('renders one <source> per modern format, in order, with responsive sizes', () => {
    const { container } = render(
      <AuthLayout
        banner={{
          ...banner,
          sources: [
            { type: 'image/avif', srcSet: '/b-640.avif 640w, /b-1344.avif 1344w' },
            { type: 'image/webp', srcSet: '/b-640.webp 640w, /b-1344.webp 1344w' },
          ],
        }}
        title="Login"
      >
        <p>conteúdo</p>
      </AuthLayout>,
    )
    const sources = container.querySelectorAll('picture > source')
    expect(sources).toHaveLength(2)
    expect(sources[0]).toHaveAttribute('type', 'image/avif')
    expect(sources[0]).toHaveAttribute('srcset', '/b-640.avif 640w, /b-1344.avif 1344w')
    expect(sources[0]).toHaveAttribute('sizes', BANNER_SIZES)
    expect(sources[1]).toHaveAttribute('type', 'image/webp')
    expect(container.querySelector('picture > img')).toBe(screen.getByRole('img', { name: 'Banner' }))
  })

  it('renders only the fallback image when no sources are given', () => {
    const { container } = render(
      <AuthLayout banner={banner} title="Login">
        <p>conteúdo</p>
      </AuthLayout>,
    )
    expect(container.querySelectorAll('picture > source')).toHaveLength(0)
  })

  it('renders the decorative background symbols hidden from assistive tech', () => {
    const { container } = render(
      <AuthLayout banner={banner} title="Login">
        <p>conteúdo</p>
      </AuthLayout>,
    )
    const symbols = container.querySelectorAll('main > [aria-hidden="true"]')
    expect(symbols).toHaveLength(2)
  })

  it('applies the banner position and omits subtitle and footer when not provided', () => {
    render(
      <AuthLayout banner={{ ...banner, position: '60% 100%' }} title="Cadastro">
        <p>conteúdo</p>
      </AuthLayout>,
    )
    expect(screen.getByRole('img', { name: 'Banner' })).toHaveStyle({ objectPosition: '60% 100%' })
    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument()
    expect(screen.getByText('conteúdo')).toBeInTheDocument()
  })
})
