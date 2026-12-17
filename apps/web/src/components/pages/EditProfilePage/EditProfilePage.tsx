import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { removeAvatar, toApiError, updateProfile, uploadAvatar } from '../../../api'
import { useSession } from '../../../session'
import { ProfileForm } from '../../organisms/ProfileForm'
import type { ProfileFormErrors, ProfileFormValues } from '../../organisms/ProfileForm'
import { AppLayout } from '../../templates/AppLayout'

const FIELDS = ['name', 'handle', 'bio', 'avatar']

function knownFieldErrors(fieldErrors: Record<string, string> | undefined): ProfileFormErrors {
  return Object.fromEntries(Object.entries(fieldErrors ?? {}).filter(([field]) => FIELDS.includes(field)))
}

/**
 * Edição do perfil (`/perfil/editar`): só para quem está logado. Salva nome, @handle e bio,
 * depois a foto (trocar ou remover), e abre o perfil com o handle novo.
 */
export function EditProfilePage() {
  const session = useSession()
  const navigate = useNavigate()
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState<string>()
  const [fieldErrors, setFieldErrors] = useState<ProfileFormErrors>()
  // Saiu pelo menu: vai para o feed (e não para o login, como numa sessão expirada).
  const [loggedOut, setLoggedOut] = useState(false)

  if (!session.authenticated) {
    return loggedOut ? <Navigate to="/" replace /> : <Navigate to="/login" replace state={{ from: '/perfil/editar' }} />
  }

  const user = session.user

  async function handleSubmit({ name, handle, bio, avatar, removeAvatar: remove }: ProfileFormValues) {
    setSubmitting(true)
    setServerError(undefined)
    setFieldErrors(undefined)
    try {
      const profile = await updateProfile({ name, handle, bio: bio || null })
      if (avatar) await uploadAvatar(avatar)
      else if (remove) await removeAvatar()
      // Recarrega o usuário da sessão (o "Perfil" do menu passa a usar o handle novo).
      session.refresh()
      navigate(`/perfil/${encodeURIComponent(profile.handle)}`)
    } catch (error) {
      const apiError = toApiError(error)
      setSubmitting(false)
      if (apiError.status === 401) {
        // Sessão expirada: o redirect para o login acontece no próximo render.
        session.refresh()
        return
      }
      const known = knownFieldErrors(apiError.fieldErrors)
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
      <title>Editar perfil | Code Connect</title>
      <AppLayout authenticated onLogout={handleLogout} activeItem="perfil">
        {user ? (
          <ProfileForm
            // Recria o formulário se o usuário da sessão mudar (ex.: outra conta).
            key={user.id}
            initial={user}
            onSubmit={handleSubmit}
            onDiscard={() => navigate(`/perfil/${encodeURIComponent(user.handle)}`)}
            submitting={submitting}
            serverError={serverError}
            fieldErrors={fieldErrors}
          />
        ) : (
          <p className="text-lg text-input">Carregando perfil…</p>
        )}
      </AppLayout>
    </>
  )
}
