import { api } from './client'
import type { LoginRequest, TokenResponse } from './types'

/** `POST /auth/tokens` — troca email e senha por um JWT. */
export async function login(credentials: LoginRequest): Promise<TokenResponse> {
  const { data } = await api.post<TokenResponse>('/auth/tokens', credentials)
  return data
}
