import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { createPost, toApiError } from '../../../api'
import { useSession } from '../../../session'
import { PostForm } from '../../organisms/PostForm'
import type { PostFormErrors, PostFormField, PostFormValues } from '../../organisms/PostForm'
import { AppLayout } from '../../templates/AppLayout'

const FIELDS: PostFormField[] = ['title', 'description', 'code', 'tags', 'thumbnail']

/** Tela "Publicar" (`/publicar`): só para quem está logado; publica e abre o post criado. */
export function NewPostPage() {
  const session = useSession()
  const navigate = useNavigate()
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState<string>()
  const [fieldErrors, setFieldErrors] = useState<PostFormErrors>()
  // Saiu pelo menu: vai para o feed (e não para o login, como numa sessão expirada).
  const [loggedOut, setLoggedOut] = useState(false)

  if (!session.authenticated) {
    return loggedOut ? (
      <Navigate to="/" replace />
    ) : (
      <Navigate to="/login" replace state={{ from: '/publicar' }} />
    )
  }

  async function handleSubmit({ title, description, code, tags, thumbnail }: PostFormValues) {
    setSubmitting(true)
    setServerError(undefined)
    setFieldErrors(undefined)
    try {
      const post = await createPost({ title, description, code: code.trim() ? code : undefined, tags, thumbnail })
      navigate(`/posts/${post.id}`)
    } catch (error) {
      const apiError = toApiError(error)
      setSubmitting(false)
      if (apiError.status === 401) {
        // Sessão expirada: o redirect para o login acontece no próximo render.
        session.refresh()
        return
      }
      const known = Object.fromEntries(
        Object.entries(apiError.fieldErrors ?? {}).filter(([field]) => FIELDS.includes(field as PostFormField)),
      ) as PostFormErrors
      if (Object.keys(known).length > 0) setFieldErrors(known)
      else setServerError(apiError.detail ?? apiError.title)
    }
  }

  function handleLogout() {
    setLoggedOut(true)
    session.logout()
  }

  return (
    <>
      <title>Publicar | Code Connect</title>
      <AppLayout authenticated onLogout={handleLogout} activeItem="publicar">
        <PostForm
          onSubmit={handleSubmit}
          onDiscard={() => navigate('/')}
          submitting={submitting}
          serverError={serverError}
          fieldErrors={fieldErrors}
        />
      </AppLayout>
    </>
  )
}
