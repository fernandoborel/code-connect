import { useCallback, useEffect, useRef } from 'react'
import { useLocation, useParams } from 'react-router'
import { createComment, getPost, listComments, toApiError } from '../../../api'
import type { CommentResponse, PostDetailsResponse } from '../../../api'
import { useKeyedState } from '../../../hooks/useKeyedState'
import { useSession } from '../../../session'
import { TextLink } from '../../atoms/TextLink'
import { Toast } from '../../atoms/Toast'
import { CodeBlock } from '../../molecules/CodeBlock'
import { CommentSection } from '../../organisms/CommentSection'
import { PostCard } from '../../organisms/PostCard'
import { AppLayout } from '../../templates/AppLayout'
import { usePostInteractions } from '../usePostInteractions'
import type { PostPatch } from '../usePostInteractions'

export const COMMENTS_PAGE_SIZE = 20

type PostState =
  | { status: 'loading' }
  | { status: 'not-found' }
  | { status: 'error'; message: string }
  | { status: 'ready'; post: PostDetailsResponse }

interface CommentsState {
  items: CommentResponse[]
  page: number
  totalCount: number
  loading: boolean
  loadingMore: boolean
  error?: string
}

const LOADING: PostState = { status: 'loading' }
const initialComments: CommentsState = { items: [], page: 0, totalCount: 0, loading: true, loadingMore: false }

/** Detalhes do post (`/posts/:postId`): card, código e comentários. Público; comentar exige sessão. */
export function PostDetailsPage() {
  const { postId = '' } = useParams()
  const location = useLocation()
  const session = useSession()
  // Recarrega ao entrar/sair (muda o `likedByMe`) e ao trocar de post.
  const postKey = `${postId}|${session.authenticated}`
  const [state, setPost, setState] = useKeyedState<PostState>(postKey, LOADING)
  const [comments, setCommentsFor, setComments] = useKeyedState<CommentsState>(postId, initialComments)
  const commentField = useRef<HTMLTextAreaElement>(null)
  const loginState = { from: `${location.pathname}${location.search}` }

  useEffect(() => {
    let ignore = false
    getPost(postId)
      .then((post) => {
        if (!ignore) setPost(postKey, { status: 'ready', post })
      })
      .catch((error: unknown) => {
        if (ignore) return
        const apiError = toApiError(error)
        setPost(
          postKey,
          apiError.status === 404 || apiError.status === 400
            ? { status: 'not-found' }
            : { status: 'error', message: apiError.detail ?? apiError.title },
        )
      })
    return () => {
      ignore = true
    }
  }, [postId, postKey, setPost])

  useEffect(() => {
    let ignore = false
    listComments(postId, { page: 1, pageSize: COMMENTS_PAGE_SIZE })
      .then((page) => {
        if (!ignore) {
          setCommentsFor(postId, {
            items: page.items,
            page: 1,
            totalCount: page.totalCount,
            loading: false,
            loadingMore: false,
          })
        }
      })
      .catch((error: unknown) => {
        if (ignore) return
        const apiError = toApiError(error)
        setCommentsFor(postId, { ...initialComments, loading: false, error: apiError.detail ?? apiError.title })
      })
    return () => {
      ignore = true
    }
  }, [postId, setCommentsFor])

  // Chegou por um link "#comentarios" (ícone de comentários no feed): rola até a seção.
  const ready = state.status === 'ready'
  useEffect(() => {
    if (ready && location.hash === '#comentarios') {
      document.getElementById('comentarios')?.scrollIntoView?.()
    }
  }, [ready, location.hash])

  const patch = useCallback<PostPatch>((id, changes) => {
    setState((current) =>
      current.status === 'ready' && current.post.id === id ? { status: 'ready', post: { ...current.post, ...changes } } : current,
    )
  }, [setState])
  const { toggleLike, share, notice } = usePostInteractions(patch)

  function goToComments() {
    document.getElementById('comentarios')?.scrollIntoView?.({ behavior: 'smooth' })
    commentField.current?.focus({ preventScroll: true })
  }

  async function loadMoreComments() {
    setComments((c) => ({ ...c, loadingMore: true }))
    try {
      const page = await listComments(postId, { page: comments.page + 1, pageSize: COMMENTS_PAGE_SIZE })
      setComments((c) => {
        const known = new Set(c.items.map((item) => item.id))
        return {
          ...c,
          items: [...c.items, ...page.items.filter((item) => !known.has(item.id))],
          page: page.page,
          totalCount: page.totalCount,
          loadingMore: false,
        }
      })
    } catch {
      setComments((c) => ({ ...c, loadingMore: false }))
    }
  }

  async function submitComment(body: string, parentId?: string): Promise<string | void> {
    try {
      const comment = await createComment(postId, { body, parentId })
      setComments((c) => {
        if (!comment.parentId) {
          return { ...c, items: [...c.items, comment], totalCount: c.totalCount + 1 }
        }
        return {
          ...c,
          items: c.items.map((thread) =>
            thread.id === comment.parentId ? { ...thread, replies: [...thread.replies, comment] } : thread,
          ),
        }
      })
      setState((current) =>
        current.status === 'ready'
          ? { status: 'ready', post: { ...current.post, commentsCount: current.post.commentsCount + 1 } }
          : current,
      )
    } catch (error) {
      const apiError = toApiError(error)
      if (apiError.status === 401) {
        session.refresh()
        return 'Sua sessão expirou. Entre novamente para comentar.'
      }
      return apiError.fieldErrors?.body ?? apiError.fieldErrors?.parentId ?? apiError.detail ?? apiError.title
    }
  }

  const title =
    state.status === 'ready'
      ? state.post.title
      : state.status === 'not-found'
        ? 'Post não encontrado'
        : 'Post'

  return (
    <>
      <title>{`${title} | Code Connect`}</title>
      {state.status === 'ready' && <meta name="description" content={state.post.description.slice(0, 160)} />}
      <AppLayout authenticated={session.authenticated} onLogout={session.logout}>
        {state.status === 'loading' && <p className="text-lg text-input">Carregando post…</p>}

        {state.status === 'not-found' && (
          <div className="flex flex-col items-start gap-4">
            <h1 className="text-2xl/normal font-semibold text-offwhite">Post não encontrado</h1>
            <p className="text-lg text-input">Ele pode ter sido removido ou o link está incorreto.</p>
            <TextLink to="/" variant="primary">
              Voltar para o feed
            </TextLink>
          </div>
        )}

        {state.status === 'error' && (
          <div className="flex flex-col items-start gap-4">
            <h1 className="text-2xl/normal font-semibold text-offwhite">Não foi possível carregar o post</h1>
            <p role="alert" className="text-lg text-danger">
              {state.message}
            </p>
            <TextLink to="/" variant="primary">
              Voltar para o feed
            </TextLink>
          </div>
        )}

        {state.status === 'ready' && (
          <>
            <div className="flex flex-col gap-6">
              <PostCard
                post={state.post}
                variant="details"
                authenticated={session.authenticated}
                onToggleLike={() => toggleLike(state.post)}
                onShare={() => share(state.post)}
                onCommentsClick={goToComments}
              />
              {state.post.code && <CodeBlock code={state.post.code} />}
            </div>
            <CommentSection
              comments={comments.items}
              authenticated={session.authenticated}
              loginState={loginState}
              onSubmit={submitComment}
              loading={comments.loading}
              loadError={comments.error}
              hasMore={comments.items.length < comments.totalCount}
              onLoadMore={loadMoreComments}
              loadingMore={comments.loadingMore}
              formRef={commentField}
            />
          </>
        )}
        <Toast message={notice} />
      </AppLayout>
    </>
  )
}
