import { useState } from 'react'
import { Icon } from '../Icon'

export type PostThumbnailSize = 'feed' | 'details'

export interface PostThumbnailProps {
  /** URL da imagem; vazia/nula (ou se falhar ao carregar) mostra o placeholder. */
  src?: string | null
  /** Texto alternativo da imagem. */
  alt: string
  /** `feed`: moldura de 240px; `details`: imagem de 320px (detalhes e Publicar). */
  size?: PostThumbnailSize
  /** `top`: só os cantos de cima arredondados (topo do card); `all`: moldura solta. */
  rounded?: 'top' | 'all'
  className?: string
}

const frames: Record<PostThumbnailSize, string> = {
  feed: 'h-60 p-6',
  details: 'px-4 py-6',
}

const images: Record<PostThumbnailSize, string> = {
  feed: 'h-full',
  details: 'h-80',
}

/**
 * Moldura cinza com a imagem do projeto (componente "card_code_editor" do Figma).
 * Quando o post não tem imagem, ou ela não carrega, mostra um placeholder do mesmo tamanho.
 */
export function PostThumbnail({ src, alt, size = 'feed', rounded = 'top', className = '' }: PostThumbnailProps) {
  // Guarda qual URL falhou: se `src` mudar, a nova imagem é tentada de novo.
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const showImage = Boolean(src) && failedSrc !== src

  return (
    <div
      className={`flex w-full flex-col bg-input ${frames[size]} ${rounded === 'top' ? 'rounded-t-lg' : 'rounded-lg'} ${className}`}
    >
      <div className={`relative w-full overflow-hidden rounded-lg shadow-editor ${images[size]}`}>
        {showImage ? (
          <img
            src={src!}
            alt={alt}
            loading="lazy"
            decoding="async"
            onError={() => setFailedSrc(src ?? null)}
            className="absolute inset-0 size-full object-cover"
          />
        ) : (
          <div
            role="img"
            aria-label={`${alt} (sem imagem)`}
            data-testid="thumbnail-placeholder"
            className="flex size-full flex-col items-center justify-center gap-2 bg-card text-input"
          >
            <Icon name="code" size={48} />
            <span aria-hidden="true" className="text-base">
              Sem imagem
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
