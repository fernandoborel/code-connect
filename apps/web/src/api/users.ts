import { api } from './client'
import type { RegisterUserRequest, UserResponse } from './types'

/** `POST /users` — cadastra um usuário (409 se o email já existe). */
export async function registerUser(request: RegisterUserRequest): Promise<void> {
  await api.post('/users', request)
}

/** `GET /users/me` — usuário autenticado (requer token). */
export async function getCurrentUser(): Promise<UserResponse> {
  const { data } = await api.get<UserResponse>('/users/me')
  return data
}
