import type { ReactNode } from 'react'
import { Avatar } from '../../atoms/Avatar'

export interface CommentItemProps {
  author: { name: string; handle: string; avatarUrl?: string | null }
  body: string
  /** Ações abaixo do texto (ex.: "Responder", "Ver respostas"). */
  children?: ReactNode
  className?: string
}

/** Um comentário: avatar, @apelido em negrito e o texto (sobre o fundo cinza da seção). */
export function CommentItem({ author, body, children, className = '' }: CommentItemProps) {
  return (
    <article className={`flex flex-col gap-2 text-card ${className}`}>
      <div className="flex items-start gap-2">
        <Avatar name={author.name} src={author.avatarUrl} />
        <p className="min-w-0 pt-0.5 text-base/normal [overflow-wrap:anywhere]">
          <span className="mr-2 font-semibold">@{author.handle}</span>
          {body}
        </p>
      </div>
      {children && <div className="flex flex-col items-start gap-2">{children}</div>}
    </article>
  )
}
