import { api } from './client'
import type { ProfileResponse } from './types'

/** `GET /profiles/{handle}` — perfil público com os contadores (404 se o handle não existe). */
export async function getProfile(handle: string): Promise<ProfileResponse> {
  const { data } = await api.get<ProfileResponse>(`/profiles/${encodeURIComponent(handle)}`)
  return data
}
