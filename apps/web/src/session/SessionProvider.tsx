import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { clearToken, getCurrentUser, getToken, toApiError } from '../api'
import type { UserResponse } from '../api'
import { SessionContext } from './SessionContext'
import type { Session } from './SessionContext'

/**
 * Estado da sessão para o app inteiro: se há token e quem é o usuário logado.
 * Os pages leem com `useSession()` e repassam só o que os componentes precisam (ex.: `authenticated`).
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [token, setTokenState] = useState(() => getToken())
  const [user, setUser] = useState<{ token: string; data: UserResponse } | null>(null)

  useEffect(() => {
    if (!token || user?.token === token) return
    let ignore = false
    getCurrentUser()
      .then((data) => {
        if (!ignore) setUser({ token, data })
      })
      .catch((error: unknown) => {
        // Token expirado ou usuário removido: encerra a sessão.
        if (!ignore && toApiError(error).status === 401) {
          clearToken()
          setTokenState(null)
        }
      })
    return () => {
      ignore = true
    }
  }, [token, user?.token])

  // Relê o token e descarta o usuário em cache, para buscar `/users/me` de novo (ex.: depois de editar o perfil).
  const refresh = useCallback(() => {
    setTokenState(getToken())
    setUser(null)
  }, [])
  const logout = useCallback(() => {
    clearToken()
    setTokenState(null)
    setUser(null)
  }, [])

  const session = useMemo<Session>(
    () => ({
      authenticated: Boolean(token),
      user: token && user?.token === token ? user.data : null,
      refresh,
      logout,
    }),
    [token, user, refresh, logout],
  )

  return <SessionContext value={session}>{children}</SessionContext>
}
