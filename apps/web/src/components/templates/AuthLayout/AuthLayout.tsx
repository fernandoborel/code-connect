import type { ReactNode } from 'react'
import { BackgroundSymbol } from '../../atoms/BackgroundSymbol'
import { Heading } from '../../atoms/Heading'
import { Logo } from '../../atoms/Logo'

export interface BannerSource {
  /** MIME type do formato (ex.: `image/avif`). */
  type: string
  /** `srcset` com descritores de largura (ex.: `/banner-640.avif 640w, /banner-1344.avif 1344w`). */
  srcSet: string
}

export interface AuthBanner {
  /** Imagem de fallback (formato universal). */
  src: string
  alt: string
  /** Dimensões intrínsecas da imagem, para o navegador reservar o espaço (evita layout shift). */
  width: number
  height: number
  /** `object-position` do banner, para enquadrar a foto como no layout (padrão: centro). */
  position?: string
  /** Formatos modernos (AVIF, WebP...) em ordem de preferência. */
  sources?: BannerSource[]
}

/**
 * Largura em que o banner é renderizado em cada breakpoint. Com `object-cover`, a imagem
 * (paisagem, 3:2) é escalada para cobrir a moldura: no desktop a moldura é retrato
 * (407×~690), então a imagem é renderizada com ~1040px de largura, e não 407px.
 */
export const BANNER_SIZES = '(min-width: 1024px) 1040px, (min-width: 768px) 624px, 540px'

export interface AuthLayoutProps {
  banner: AuthBanner
  title: string
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
}

/**
 * Layout base das telas de autenticação (Login, Cadastro...).
 * Mobile/tablet: banner no topo do card e conteúdo abaixo.
 * Desktop (lg): banner à esquerda e conteúdo (título, formulário, rodapé) à direita.
 */
export function AuthLayout({
  banner,
  title,
  subtitle,
  children,
  footer,
}: AuthLayoutProps) {
  return (
    <main className="relative flex min-h-svh items-center justify-center overflow-hidden bg-page px-4 py-14 md:py-20">
      <BackgroundSymbol className="absolute left-0 top-0 h-[91px] w-[76px] md:h-[340px] md:w-[285px] lg:left-[7.4%] lg:h-[486px] lg:w-[407px]" />
      <BackgroundSymbol className="absolute bottom-0 right-0 h-[92px] w-[77px] md:bottom-14 md:h-[343px] md:w-[288px] lg:bottom-0 lg:right-[7.4%] lg:h-[486px] lg:w-[407px]" />

      <div className="relative flex w-full max-w-[648px] flex-col gap-8 rounded-2xl border border-page bg-card px-4 py-8 md:rounded-4xl md:px-[60px] md:py-14 lg:max-w-[996px] lg:flex-row lg:justify-between lg:px-[78px]">
        <figure className="relative h-[360px] w-full shrink-0 overflow-hidden md:h-[415px] lg:h-auto lg:w-[407px]">
          <picture>
            {banner.sources?.map(({ type, srcSet }) => (
              <source key={type} type={type} srcSet={srcSet} sizes={BANNER_SIZES} />
            ))}
            <img
              src={banner.src}
              alt={banner.alt}
              width={banner.width}
              height={banner.height}
              fetchPriority="high"
              loading="eager"
              className="absolute inset-0 size-full object-cover"
              style={banner.position ? { objectPosition: banner.position } : undefined}
            />
          </picture>
          <div className="absolute inset-x-0 bottom-6 flex justify-center md:bottom-8">
            <Logo />
          </div>
        </figure>

        <section className="flex flex-col gap-8 md:px-6 lg:w-[410px] lg:shrink-0 lg:self-center lg:px-8">
          <header className="flex flex-col gap-6">
            <Heading>{title}</Heading>
            {subtitle && <Heading level={2}>{subtitle}</Heading>}
          </header>
          <div>{children}</div>
          {footer && <div className="flex flex-col gap-6">{footer}</div>}
        </section>
      </div>
    </main>
  )
}
