import { useCallback, useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router'
import { getProfile, listPosts, toApiError } from '../../../api'
import type { PostListParams, PostSummaryResponse, ProfileResponse } from '../../../api'
import { useKeyedState } from '../../../hooks/useKeyedState'
import { useSession } from '../../../session'
import { Button } from '../../atoms/Button'
import { TextLink } from '../../atoms/TextLink'
import { Toast } from '../../atoms/Toast'
import { Tabs } from '../../molecules/Tabs'
import { PostCard } from '../../organisms/PostCard'
import { ProfileHeader } from '../../organisms/ProfileHeader'
import { AppLayout } from '../../templates/AppLayout'
import { usePostInteractions } from '../usePostInteractions'
import type { PostPatch } from '../usePostInteractions'

export const PROFILE_PAGE_SIZE = 12

export type ProfileTab = 'projetos' | 'aprovados' | 'compartilhados'

type ProfileState =
  | { status: 'loading' }
  | { status: 'not-found' }
  | { status: 'error'; message: string }
  | { status: 'ready'; profile: ProfileResponse }

type PostsState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; items: PostSummaryResponse[]; totalCount: number; page: number }

const LOADING_PROFILE: ProfileState = { status: 'loading' }
const LOADING_POSTS: PostsState = { status: 'loading' }

const TABS: ProfileTab[] = ['projetos', 'aprovados', 'compartilhados']

/** Filtro de `GET /posts` de cada aba. */
function tabFilter(tab: ProfileTab, userId: string): PostListParams {
  if (tab === 'aprovados') return { likedBy: userId }
  if (tab === 'compartilhados') return { sharedBy: userId }
  return { authorId: userId }
}

function emptyMessage(tab: ProfileTab, isOwner: boolean, handle: string) {
  if (tab === 'aprovados') return isOwner ? 'Você ainda não curtiu nenhum projeto.' : `@${handle} ainda não curtiu nenhum projeto.`
  if (tab === 'compartilhados') {
    return isOwner ? 'Você ainda não compartilhou nenhum projeto.' : `@${handle} ainda não compartilhou nenhum projeto.`
  }
  return isOwner ? 'Você ainda não publicou nenhum projeto.' : `@${handle} ainda não publicou nenhum projeto.`
}

/**
 * Perfil público (`/perfil/:handle`): cabeçalho com foto, bio e contadores, e as abas
 * "Meus projetos" (posts do usuário), "Aprovados" (curtidos) e "Compartilhados". A aba fica na URL (`?aba=`).
 */
export function ProfilePage() {
  const { handle = '' } = useParams()
  const session = useSession()
  const [params, setParams] = useSearchParams()
  const requestedTab = params.get('aba')
  const tab: ProfileTab = TABS.includes(requestedTab as ProfileTab) ? (requestedTab as ProfileTab) : 'projetos'
  const [loadingMore, setLoadingMore] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  const profileKey = `${handle}|${reloadKey}`
  const [profileState, setProfile] = useKeyedState<ProfileState>(profileKey, LOADING_PROFILE)
  useEffect(() => {
    let ignore = false
    getProfile(handle)
      .then((profile) => {
        if (!ignore) setProfile(profileKey, { status: 'ready', profile })
      })
      .catch((error: unknown) => {
        if (ignore) return
        const apiError = toApiError(error)
        setProfile(
          profileKey,
          apiError.status === 404 ? { status: 'not-found' } : { status: 'error', message: apiError.detail ?? apiError.title },
        )
      })
    return () => {
      ignore = true
    }
  }, [handle, profileKey, setProfile])

  const profile = profileState.status === 'ready' ? profileState.profile : null
  const userId = profile?.id ?? null
  // Recarrega ao trocar de aba ou de perfil, e ao entrar/sair (muda o `likedByMe`).
  const postsKey = JSON.stringify([userId, tab, session.authenticated, reloadKey])
  const [posts, setPostsFor, setPosts] = useKeyedState<PostsState>(postsKey, LOADING_POSTS)
  useEffect(() => {
    if (!userId) return
    let ignore = false
    listPosts({ ...tabFilter(tab, userId), page: 1, pageSize: PROFILE_PAGE_SIZE })
      .then((page) => {
        if (!ignore) setPostsFor(postsKey, { status: 'ready', items: page.items, totalCount: page.totalCount, page: 1 })
      })
      .catch((error: unknown) => {
        if (ignore) return
        const apiError = toApiError(error)
        setPostsFor(postsKey, { status: 'error', message: apiError.detail ?? apiError.title })
      })
    return () => {
      ignore = true
    }
  }, [userId, tab, postsKey, setPostsFor])

  const patch = useCallback<PostPatch>(
    (postId, changes) => {
      setPosts((current) =>
        current.status === 'ready'
          ? { ...current, items: current.items.map((p) => (p.id === postId ? { ...p, ...changes } : p)) }
          : current,
      )
    },
    [setPosts],
  )
  const { toggleLike, share, notice } = usePostInteractions(patch)

  async function loadMore() {
    if (posts.status !== 'ready' || !userId) return
    setLoadingMore(true)
    try {
      const page = await listPosts({ ...tabFilter(tab, userId), page: posts.page + 1, pageSize: PROFILE_PAGE_SIZE })
      setPosts((current) => {
        if (current.status !== 'ready') return current
        const known = new Set(current.items.map((p) => p.id))
        return {
          status: 'ready',
          items: [...current.items, ...page.items.filter((p) => !known.has(p.id))],
          totalCount: page.totalCount,
          page: page.page,
        }
      })
    } catch {
      // Mantém o que já foi carregado; o botão continua disponível para tentar de novo.
    } finally {
      setLoadingMore(false)
    }
  }

  function changeTab(next: ProfileTab) {
    setParams(
      (current) => {
        const updated = new URLSearchParams(current)
        if (next === 'projetos') updated.delete('aba')
        else updated.set('aba', next)
        return updated
      },
      { replace: true },
    )
  }

  const isOwner = Boolean(profile && session.user?.id === profile.id)
  const title =
    profileState.status === 'ready'
      ? `${profileState.profile.name} (@${profileState.profile.handle})`
      : profileState.status === 'not-found'
        ? 'Perfil não encontrado'
        : 'Perfil'

  return (
    <>
      <title>{`${title} | Code Connect`}</title>
      {profile?.bio && <meta name="description" content={profile.bio.slice(0, 160)} />}
      <AppLayout authenticated={session.authenticated} onLogout={session.logout} activeItem={isOwner ? 'perfil' : undefined}>
        {profileState.status === 'loading' && <p className="text-lg text-input">Carregando perfil…</p>}

        {profileState.status === 'not-found' && (
          <div className="flex flex-col items-start gap-4">
            <h1 className="text-2xl/normal font-semibold text-offwhite">Perfil não encontrado</h1>
            <p className="text-lg text-input">Não existe ninguém com o @{handle}. Confira o link.</p>
            <TextLink to="/" variant="primary">
              Voltar para o feed
            </TextLink>
          </div>
        )}

        {profileState.status === 'error' && (
          <div className="flex flex-col items-start gap-4">
            <h1 className="text-2xl/normal font-semibold text-offwhite">Não foi possível carregar o perfil</h1>
            <p role="alert" className="text-lg text-danger">
              {profileState.message}
            </p>
            <div className="w-56">
              <Button variant="outline" size="sm" onClick={() => setReloadKey((k) => k + 1)}>
                Tentar novamente
              </Button>
            </div>
          </div>
        )}

        {profile && (
          <>
            <ProfileHeader profile={profile} isOwner={isOwner} />

            <div className="flex flex-col gap-8">
              <Tabs
                label="Projetos do perfil"
                items={[
                  { value: 'projetos', label: isOwner ? 'Meus projetos' : 'Projetos' },
                  { value: 'aprovados', label: 'Aprovados' },
                  { value: 'compartilhados', label: 'Compartilhados' },
                ]}
                value={tab}
                onChange={changeTab}
                className="flex-wrap gap-y-2"
              />

              <section aria-label="Posts" aria-busy={posts.status === 'loading'} className="flex flex-col gap-8">
                {posts.status === 'loading' && <p className="text-center text-lg text-input">Carregando posts…</p>}

                {posts.status === 'error' && (
                  <div role="alert" className="flex flex-col items-center gap-4 text-center">
                    <p className="text-lg text-danger">{posts.message}</p>
                    <div className="w-56">
                      <Button variant="outline" size="sm" onClick={() => setReloadKey((k) => k + 1)}>
                        Tentar novamente
                      </Button>
                    </div>
                  </div>
                )}

                {posts.status === 'ready' && posts.items.length === 0 && (
                  <p className="text-center text-lg text-input">{emptyMessage(tab, isOwner, profile.handle)}</p>
                )}

                {posts.status === 'ready' && posts.items.length > 0 && (
                  <>
                    {/* Como no Figma: 1 coluna no mobile e no tablet, 2 no desktop. */}
                    <ul className="grid gap-6 lg:grid-cols-2">
                      {posts.items.map((post) => (
                        <li key={post.id} className="flex">
                          <PostCard
                            className="w-full"
                            post={post}
                            authenticated={session.authenticated}
                            onToggleLike={() => toggleLike(post)}
                            onShare={() => share(post)}
                          />
                        </li>
                      ))}
                    </ul>
                    {posts.items.length < posts.totalCount && (
                      <div className="w-full self-center sm:w-64">
                        <Button variant="outline" onClick={loadMore} disabled={loadingMore}>
                          {loadingMore ? 'Carregando…' : 'Carregar mais'}
                        </Button>
                      </div>
                    )}
                  </>
                )}
              </section>
            </div>
          </>
        )}
        <Toast message={notice} />
      </AppLayout>
    </>
  )
}
