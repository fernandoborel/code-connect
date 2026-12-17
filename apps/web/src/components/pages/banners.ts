import type { AuthBanner } from '../templates/AuthLayout'

/** Larguras geradas por `pnpm web images` (scripts/optimize-images.mjs) — mantenha em sincronia. */
const WIDTHS = [640, 1040, 1344]

const FORMATS = [
  { ext: 'avif', type: 'image/avif' },
  { ext: 'webp', type: 'image/webp' },
]

/**
 * Monta o banner responsivo a partir do nome base do arquivo em `public/`
 * (ex.: `banner-login` → `banner-login.png` + variantes AVIF/WebP).
 */
export function responsiveBanner(name: string, alt: string, position?: string): AuthBanner {
  return {
    src: `/${name}.png`,
    alt,
    width: 1344,
    height: 896,
    position,
    sources: FORMATS.map(({ ext, type }) => ({
      type,
      srcSet: WIDTHS.map((w) => `/${name}-${w}.${ext} ${w}w`).join(', '),
    })),
  }
}
