export interface AvatarProps {
  /** Nome da pessoa: gera as iniciais quando não há foto. */
  name: string
  src?: string | null
  /** Lado em px (padrão 32, como no Figma). */
  size?: number
  className?: string
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? '?').slice(0, 2)
  return letters.toUpperCase()
}

/** Foto redonda do usuário; sem foto, mostra as iniciais. Decorativo: o nome aparece ao lado. */
export function Avatar({ name, src, size = 32, className = '' }: AvatarProps) {
  const style = { width: size, height: size }
  if (src) {
    return (
      <img
        src={src}
        alt=""
        width={size}
        height={size}
        className={`shrink-0 rounded-full object-cover ${className}`}
      />
    )
  }
  return (
    <span
      aria-hidden="true"
      data-testid="avatar-initials"
      style={style}
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-card ${className}`}
    >
      {initials(name)}
    </span>
  )
}
