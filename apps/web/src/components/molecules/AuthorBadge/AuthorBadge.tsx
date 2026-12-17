import { Avatar } from '../../atoms/Avatar'

export interface AuthorBadgeProps {
  name: string
  /** Apelido sem o `@`. */
  handle: string
  avatarUrl?: string | null
  className?: string
}

/** Avatar + @apelido do autor (componente "Usuário" do Figma). */
export function AuthorBadge({ name, handle, avatarUrl, className = '' }: AuthorBadgeProps) {
  return (
    <span className={`inline-flex items-center gap-2 text-base/normal font-semibold text-input ${className}`}>
      <Avatar name={name} src={avatarUrl} />
      <span>
        <span className="sr-only">Publicado por </span>@{handle}
      </span>
    </span>
  )
}
