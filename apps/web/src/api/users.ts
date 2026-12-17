import { api } from './client'
import type { AvatarResponse, ProfileResponse, RegisterUserRequest, UpdateProfileRequest, UserResponse } from './types'

/** `POST /users` — cadastra um usuário (409 se o email já existe). */
export async function registerUser(request: RegisterUserRequest): Promise<void> {
  await api.post('/users', request)
}

/** `GET /users/me` — usuário autenticado (requer token). */
export async function getCurrentUser(): Promise<UserResponse> {
  const { data } = await api.get<UserResponse>('/users/me')
  return data
}

/** `PUT /users/me/profile` — nome, @handle e bio (409 se o handle já estiver em uso); requer token. */
export async function updateProfile(request: UpdateProfileRequest): Promise<ProfileResponse> {
  const { data } = await api.put<ProfileResponse>('/users/me/profile', request)
  return data
}

/** `PUT /users/me/avatar` (multipart) — troca a foto de perfil; requer token. */
export async function uploadAvatar(file: File): Promise<AvatarResponse> {
  const form = new FormData()
  form.append('avatar', file)
  const { data } = await api.put<AvatarResponse>('/users/me/avatar', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

/** `DELETE /users/me/avatar` — remove a foto de perfil (idempotente); requer token. */
export async function removeAvatar(): Promise<void> {
  await api.delete('/users/me/avatar')
}
