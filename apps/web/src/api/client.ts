import axios from 'axios'
import { clearToken, getToken } from './tokenStorage'

/**
 * Instância do axios para a API. Em desenvolvimento, `/api` é encaminhado pelo proxy
 * do Vite (vite.config.ts); em outros ambientes, defina `VITE_API_URL`.
 */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api/v1',
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(undefined, (error: unknown) => {
  // 401 numa requisição autenticada = token expirado ou inválido: descarta a sessão.
  if (axios.isAxiosError(error) && error.response?.status === 401 && error.config?.headers.Authorization) {
    clearToken()
  }
  return Promise.reject(error)
})
