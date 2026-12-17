import { describe, expect, it } from 'vitest'
import { responsiveBanner } from './banners'

describe('responsiveBanner', () => {
  it('builds the PNG fallback with intrinsic size and position', () => {
    const banner = responsiveBanner('banner-login', 'Texto alternativo', '51% 70%')
    expect(banner).toMatchObject({
      src: '/banner-login.png',
      alt: 'Texto alternativo',
      width: 1344,
      height: 896,
      position: '51% 70%',
    })
  })

  it('lists AVIF before WebP, each with every generated width', () => {
    const { sources } = responsiveBanner('banner-cadastro', 'alt')
    expect(sources).toEqual([
      {
        type: 'image/avif',
        srcSet:
          '/banner-cadastro-640.avif 640w, /banner-cadastro-1040.avif 1040w, /banner-cadastro-1344.avif 1344w',
      },
      {
        type: 'image/webp',
        srcSet:
          '/banner-cadastro-640.webp 640w, /banner-cadastro-1040.webp 1040w, /banner-cadastro-1344.webp 1344w',
      },
    ])
  })
})
