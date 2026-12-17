import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { likePost, toApiError, unlikePost } from '../../api'
import { useSession } from '../../session'

interface LikeablePost {
  id: string
  title: string
  likedByMe: boolean
  likesCount: number
}

/** Mudança parcial em um post da tela (curtida otimista e rollback). */
export type PostPatch = (postId: string, changes: Pick<LikeablePost, 'likedByMe' | 'likesCount'>) => void

const NOTICE_MS = 3000

/**
 * Curtir (otimista, com rollback) e compartilhar, comuns ao feed e aos detalhes.
 * Um 401 ao curtir encerra a sessão local e leva ao login, voltando a esta página depois.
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

  const share = useCallback(async (post: Pick<LikeablePost, 'id' | 'title'>) => {
    const url = `${window.location.origin}/posts/${post.id}`
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: post.title, url })
        return
      } catch (error) {
        // A pessoa fechou o menu de compartilhar: nada a fazer.
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      setNotice('Link copiado!')
    } catch {
      setNotice(`Copie o link: ${url}`)
    }
  }, [])

  return { toggleLike, share, notice }
}
