export interface ResponsiveImageSource {
  /** MIME type do formato (ex.: `image/avif`). */
  type: string
  /** `srcset` com descritores de largura (ex.: `/foto-640.avif 640w, /foto-1024.avif 1024w`). */
  srcSet: string
}

export interface ResponsiveImageProps {
  /** Imagem de fallback (formato universal). */
  src: string
  /** Texto alternativo; use `''` para imagens decorativas. */
  alt: string
  /** Dimensões intrínsecas, para o navegador reservar o espaço. */
  width: number
  height: number
  /** Formatos modernos (AVIF, WebP...) em ordem de preferência. */
  sources?: ResponsiveImageSource[]
  /** Largura renderizada por breakpoint (atributo `sizes`). */
  sizes?: string
  /** Moldura (tamanho, cantos): a imagem é recortada nela. */
  className?: string
  /** Posição/escala da imagem dentro da moldura (padrão: cobre a moldura inteira). */
  imageClassName?: string
  /** Carregamento imediato, para imagens no topo da página. */
  priority?: boolean
}

/**
 * Imagem com formatos modernos (`<picture>`) recortada numa moldura, como os frames de imagem
 * do Figma. O recorte usa `object-cover`, então a imagem nunca é distorcida.
 */
export function ResponsiveImage({
  src,
  alt,
  width,
  height,
  sources = [],
  sizes,
  className = '',
  imageClassName = 'inset-0 size-full',
  priority = false,
}: ResponsiveImageProps) {
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <picture>
        {sources.map(({ type, srcSet }) => (
          <source key={type} type={type} srcSet={srcSet} sizes={sizes} />
        ))}
        <img
          src={src}
          alt={alt}
          width={width}
          height={height}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          className={`absolute max-w-none object-cover ${imageClassName}`}
        />
      </picture>
    </div>
  )
}
