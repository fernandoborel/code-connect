import { use } from 'react'
import { clearToken, getToken } from '../api'
import { SessionContext } from './SessionContext'
import type { Session } from './SessionContext'

/**
 * Sessão atual. Fora de um `SessionProvider` (ex.: testes de um page isolado), cai num fallback
 * que lê o token direto do storage, sem carregar o usuário.
 */
export function useSession(): Session {
  return (
    use(SessionContext) ?? {
      authenticated: Boolean(getToken()),
      user: null,
      refresh: () => {},
      logout: clearToken,
    }
  )
}
