import { Navigate } from 'react-router'
import { useSession } from '../../../session'
import { AppLayout } from '../../templates/AppLayout'

/** Item "Perfil" do menu (`/perfil`): leva ao perfil da pessoa logada; sem sessão, ao login. */
export function MyProfilePage() {
  const session = useSession()

  if (!session.authenticated) {
    return <Navigate to="/login" replace state={{ from: '/perfil' }} />
  }

  // Uma API desatualizada devolve `/users/me` sem `handle`: não monta `/perfil/undefined`.
  if (session.user?.handle) {
    return <Navigate to={`/perfil/${encodeURIComponent(session.user.handle)}`} replace />
  }

  return (
    <>
      <title>Perfil | Code Connect</title>
      <AppLayout authenticated onLogout={session.logout} activeItem="perfil">
        {session.user ? (
          <p role="alert" className="text-lg text-danger">
            Não foi possível abrir seu perfil agora. Tente novamente mais tarde.
          </p>
        ) : (
          // O usuário ainda está vindo de `GET /users/me`.
          <p className="text-lg text-input">Carregando perfil…</p>
        )}
      </AppLayout>
    </>
  )
}
