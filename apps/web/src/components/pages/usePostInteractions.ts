import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { likePost, sharePost, toApiError, unlikePost } from '../../api'
import { useSession } from '../../session'

interface LikeablePost {
  id: string
  title: string
  likedByMe: boolean
  likesCount: number
}

interface ShareablePost {
  id: string
  title: string
  sharedByMe?: boolean
  sharesCount?: number
}

type PostCounters = Pick<LikeablePost, 'likedByMe' | 'likesCount'> & Required<Pick<ShareablePost, 'sharedByMe' | 'sharesCount'>>

/** Mudança parcial em um post da tela (curtida/compartilhamento otimistas e rollback). */
export type PostPatch = (postId: string, changes: Partial<PostCounters>) => void

const NOTICE_MS = 3000

/**
 * Curtir (otimista, com rollback) e compartilhar, comuns ao feed, aos detalhes e ao perfil.
 * Um 401 ao curtir encerra a sessão local e leva ao login, voltando a esta página depois.
 * Com sessão, um compartilhamento concluído é registrado na API (aba "Compartilhados" do perfil).
 */
export function usePostInteractions(patch: PostPatch) {
  const session = useSession()
  const navigate = useNavigate()
  const location = useLocation()
  const pending = useRef(new Set<string>())
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    if (!notice) return
    const id = setTimeout(() => setNotice(null), NOTICE_MS)
    return () => clearTimeout(id)
  }, [notice])

  const toggleLike = useCallback(
    async (post: LikeablePost) => {
      if (pending.current.has(post.id)) return
      pending.current.add(post.id)
      const liked = !post.likedByMe
      patch(post.id, { likedByMe: liked, likesCount: Math.max(0, post.likesCount + (liked ? 1 : -1)) })
      try {
        await (liked ? likePost(post.id) : unlikePost(post.id))
      } catch (error) {
        patch(post.id, { likedByMe: post.likedByMe, likesCount: post.likesCount })
        if (toApiError(error).status === 401) {
          session.refresh()
          navigate('/login', { state: { from: `${location.pathname}${location.search}` } })
        } else {
          setNotice('Não foi possível registrar a curtida. Tente novamente.')
        }
      } finally {
        pending.current.delete(post.id)
      }
    },
    [patch, session, navigate, location.pathname, location.search],
  )

  /** Registra o compartilhamento concluído (só com sessão; o contador sobe na hora e volta se falhar). */
  const registerShare = useCallback(
    async (post: ShareablePost) => {
      if (!session.authenticated) return
      const firstShare = post.sharedByMe === false
      if (firstShare) {
        patch(post.id, { sharedByMe: true, sharesCount: (post.sharesCount ?? 0) + 1 })
      }
      try {
        await sharePost(post.id)
      } catch (error) {
        if (firstShare) {
          patch(post.id, { sharedByMe: false, sharesCount: post.sharesCount ?? 0 })
        }
        // O link já foi compartilhado; só a contagem não foi registrada.
        if (toApiError(error).status === 401) session.refresh()
      }
    },
    [patch, session],
  )

  const share = useCallback(
    async (post: ShareablePost) => {
      const url = `${window.location.origin}/posts/${post.id}`
      if (typeof navigator.share === 'function') {
        try {
          await navigator.share({ title: post.title, url })
          await registerShare(post)
          return
        } catch (error) {
          // A pessoa fechou o menu de compartilhar: nada a fazer.
          if (error instanceof DOMException && error.name === 'AbortError') return
        }
      }
      try {
        await navigator.clipboard.writeText(url)
      } catch {
        setNotice(`Copie o link: ${url}`)
        return
      }
      setNotice('Link copiado!')
      await registerShare(post)
    },
    [registerShare],
  )

  return { toggleLike, share, notice }
}
