import { Icon } from '../Icon'

export type TagSize = 'sm' | 'md'

export interface TagProps {
  label: string
  /** `md` (18px, filtros do feed) ou `sm` (16px, dentro dos cards). */
  size?: TagSize
  /** Torna a tag clicável (ex.: sugestão de filtro). */
  onClick?: () => void
  /** Mostra o botão × e destaca a tag (filtro ativo). */
  onRemove?: () => void
  /** Nome acessível do botão de remover (padrão: "Remover <label>"). */
  removeLabel?: string
  className?: string
}

const sizes: Record<TagSize, string> = {
  sm: 'text-base/normal',
  md: 'text-lg/normal',
}

/** Chip de tag. Estática, clicável (`onClick`) ou removível (`onRemove`). */
export function Tag({ label, size = 'md', onClick, onRemove, removeLabel, className = '' }: TagProps) {
  const base = `inline-flex items-center gap-2.5 rounded px-2 py-1 text-card ${sizes[size]} ${className}`

  if (onRemove) {
    return (
      <span className={`bg-input ${base}`}>
        {label}
        <button
          type="button"
          onClick={onRemove}
          aria-label={removeLabel ?? `Remover ${label}`}
          className="-m-1 flex cursor-pointer rounded p-1 transition hover:bg-card/10 focus-visible:outline-2 focus-visible:outline-primary"
        >
          <Icon name="close" size={16} />
        </button>
      </span>
    )
  }

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`cursor-pointer bg-muted transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${base}`}
      >
        {label}
      </button>
    )
  }

  return <span className={`bg-muted ${base}`}>{label}</span>
}
