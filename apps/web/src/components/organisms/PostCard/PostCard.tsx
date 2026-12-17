import { Link, useLocation } from 'react-router'
import { PostThumbnail } from '../../atoms/PostThumbnail'
import { Tag } from '../../atoms/Tag'
import { ActionCounter } from '../../molecules/ActionCounter'
import { AuthorBadge } from '../../molecules/AuthorBadge'

export interface PostCardPost {
  id: string
  title: string
  description: string
  thumbnailUrl: string | null
  tags: string[]
  author: { name: string; handle: string; avatarUrl?: string | null }
  likesCount: number
  commentsCount: number
  /** Opcional: sem ele, o compartilhar aparece sem contador. */
  sharesCount?: number
  likedByMe: boolean
}

export type PostCardVariant = 'feed' | 'details'

export interface PostCardProps {
  post: PostCardPost
  /** `feed`: card compacto que leva aos detalhes; `details`: card do topo da página do post. */
  variant?: PostCardVariant
  /** Sem sessão, curtir leva ao login (e volta para esta página depois). */
  authenticated: boolean
  onToggleLike?: () => void
  onShare?: () => void
  /** Nos detalhes: leva aos comentários da própria página (no feed, o ícone abre os detalhes). */
  onCommentsClick?: () => void
  className?: string
}

/**
 * Card de publicação (componente "Card publicação" do Figma): imagem, título, descrição, tags,
 * ações (curtir, compartilhar, comentar) e autor. Usado no feed e na página de detalhes.
 */
export function PostCard({
  post,
  variant = 'feed',
  authenticated,
  onToggleLike,
  onShare,
  onCommentsClick,
  className = '',
}: PostCardProps) {
  const location = useLocation()
  const isFeed = variant === 'feed'
  const detailsPath = `/posts/${post.id}`
  const TitleTag = isFeed ? 'h2' : 'h1'

  return (
    <article className={`relative flex flex-col ${className}`}>
      <PostThumbnail
        src={post.thumbnailUrl}
        alt={`Imagem do projeto ${post.title}`}
        size={isFeed ? 'feed' : 'details'}
      />
      <div className="flex flex-1 flex-col gap-4 rounded-b-lg bg-card p-4">
        <div className="flex flex-col gap-2 text-muted">
          <TitleTag className={`font-semibold ${isFeed ? 'text-lg/normal' : 'text-xl/normal'}`}>
            {isFeed ? (
              // O link "estica" sobre o card inteiro (after:inset-0); as ações ficam acima dele (z-10).
              <Link
                to={detailsPath}
                className="rounded after:absolute after:inset-0 after:rounded-lg hover:text-offwhite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {post.title}
              </Link>
            ) : (
              post.title
            )}
          </TitleTag>
          <p className={`text-base/normal [overflow-wrap:anywhere] ${isFeed ? 'line-clamp-3' : 'whitespace-pre-line'}`}>
            {post.description}
          </p>
        </div>

        {post.tags.length > 0 && (
          <ul aria-label="Tags" className="flex flex-wrap gap-2.5">
            {post.tags.map((tag) => (
              <li key={tag}>
                <Tag label={tag} size="sm" />
              </li>
            ))}
          </ul>
        )}

        <div className="mt-auto flex flex-wrap items-center justify-between gap-4">
          <div className="relative z-10 flex items-center gap-4">
            {authenticated ? (
              <ActionCounter
                icon="code"
                label="Curtir"
                count={post.likesCount}
                pressed={post.likedByMe}
                onClick={onToggleLike}
              />
            ) : (
              <ActionCounter
                icon="code"
                label="Entre para curtir"
                count={post.likesCount}
                to="/login"
                state={{ from: `${location.pathname}${location.search}` }}
              />
            )}
            <ActionCounter icon="share" label="Compartilhar" count={post.sharesCount} onClick={onShare} />
            {onCommentsClick ? (
              <ActionCounter icon="chat" label="Comentários" count={post.commentsCount} onClick={onCommentsClick} />
            ) : (
              <ActionCounter
                icon="chat"
                label="Comentários"
                count={post.commentsCount}
                to={`${detailsPath}#comentarios`}
              />
            )}
          </div>
          <AuthorBadge name={post.author.name} handle={post.author.handle} avatarUrl={post.author.avatarUrl} />
        </div>
      </div>
    </article>
  )
}
