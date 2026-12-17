import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ResponsiveImage } from './ResponsiveImage'

describe('ResponsiveImage', () => {
  it('renders the fallback image covering the frame, lazily by default', () => {
    const { container } = render(
      <ResponsiveImage src="/foto.png" alt="Foto" width={1024} height={1024} className="h-40 w-full" />,
    )
    const img = screen.getByRole('img', { name: 'Foto' })
    expect(img).toHaveAttribute('src', '/foto.png')
    expect(img).toHaveAttribute('width', '1024')
    expect(img).toHaveAttribute('height', '1024')
    expect(img).toHaveAttribute('loading', 'lazy')
    expect(img).not.toHaveAttribute('fetchpriority')
    expect(img).toHaveClass('absolute', 'object-cover', 'inset-0', 'size-full')
    expect(container.firstElementChild).toHaveClass('relative', 'overflow-hidden', 'h-40', 'w-full')
    expect(container.querySelectorAll('source')).toHaveLength(0)
  })

  it('renders the modern sources with sizes, in order', () => {
    const { container } = render(
      <ResponsiveImage
        src="/foto.png"
        alt=""
        width={1024}
        height={1024}
        sizes="100vw"
        sources={[
          { type: 'image/avif', srcSet: '/foto-640.avif 640w' },
          { type: 'image/webp', srcSet: '/foto-640.webp 640w' },
        ]}
      />,
    )
    const sources = [...container.querySelectorAll('source')]
    expect(sources.map((s) => s.getAttribute('type'))).toEqual(['image/avif', 'image/webp'])
    expect(sources[0]).toHaveAttribute('srcset', '/foto-640.avif 640w')
    expect(sources[0]).toHaveAttribute('sizes', '100vw')
  })

  it('loads eagerly with high priority and accepts a custom crop', () => {
    const { container } = render(
      <ResponsiveImage src="/foto.png" alt="" width={10} height={10} priority imageClassName="left-0 top-[-50%] w-full" />,
    )
    const img = container.querySelector('img')
    expect(img).toHaveAttribute('loading', 'eager')
    expect(img).toHaveAttribute('fetchpriority', 'high')
    expect(img).toHaveClass('left-0', 'top-[-50%]', 'w-full')
    expect(img).not.toHaveClass('inset-0')
  })
})
