import { useState } from 'react'

export interface AvatarProps {
  /** Nome da pessoa: gera as iniciais quando não há foto. */
  name: string
  src?: string | null
  /** Lado em px (padrão 32, como no Figma). Ignorado quando `variant="profile"`. */
  size?: number
  /** `profile`: avatar grande e responsivo do cabeçalho do perfil (128 → 192 → 256px). */
  variant?: 'default' | 'profile'
  className?: string
}

/** Lado do avatar de perfil no desktop (254px no Figma → `size-64`). */
const PROFILE_SIZE = 256
const PROFILE_CLASSES = 'size-32 md:size-48 lg:size-64'

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? '?').slice(0, 2)
  return letters.toUpperCase()
}

function initialsTextClass(size: number) {
  if (size >= 96) return 'text-3xl'
  if (size >= 48) return 'text-lg'
  return 'text-xs'
}

/**
 * Foto redonda do usuário; sem foto (ou se a imagem falhar), mostra as iniciais.
 * Decorativo: o nome aparece ao lado.
 */
export function Avatar({ name, src, size = 32, variant = 'default', className = '' }: AvatarProps) {
  // Guarda qual `src` falhou: uma URL nova tenta carregar de novo, sem precisar de efeito.
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const isProfile = variant === 'profile'
  const side = isProfile ? PROFILE_SIZE : size
  const sizeClasses = isProfile ? PROFILE_CLASSES : ''
  const style = isProfile ? undefined : { width: size, height: size }

  if (src && failedSrc !== src) {
    return (
      <img
        src={src}
        alt=""
        width={side}
        height={side}
        onError={() => setFailedSrc(src)}
        className={`shrink-0 rounded-full object-cover ${sizeClasses} ${className}`}
      />
    )
  }

  const textClass = isProfile ? 'text-3xl md:text-5xl' : initialsTextClass(size)
  return (
    <span
      aria-hidden="true"
      data-testid="avatar-initials"
      style={style}
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-muted font-semibold text-card ${textClass} ${sizeClasses} ${className}`}
    >
      {initials(name)}
    </span>
  )
}
