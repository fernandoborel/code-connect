import { createContext } from 'react'
import type { UserResponse } from '../api'

export interface Session {
  /** Há um token salvo (a sessão é considerada ativa até a API responder 401). */
  authenticated: boolean
  /** Usuário logado, quando já carregado de `GET /users/me`. */
  user: UserResponse | null
  /** Relê o token salvo e recarrega o usuário (ex.: depois do login, de um 401 ou de editar o perfil). */
  refresh: () => void
  /** Apaga o token e encerra a sessão. */
  logout: () => void
}

export const SessionContext = createContext<Session | null>(null)
