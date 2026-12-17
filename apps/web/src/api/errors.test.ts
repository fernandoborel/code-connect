import { AxiosError } from 'axios'
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import { describe, expect, it } from 'vitest'
import { NETWORK_ERROR_MESSAGE, UNEXPECTED_ERROR_MESSAGE, toApiError } from './errors'

function httpError(status: number, data?: unknown) {
  const config = { headers: {} } as InternalAxiosRequestConfig
  const response = { status, data, statusText: '', headers: {}, config } as AxiosResponse
  return new AxiosError('fail', 'ERR_BAD_REQUEST', config, {}, response)
}

describe('toApiError', () => {
  it('maps a Problem Details response', () => {
    const error = httpError(401, { title: 'Credenciais inválidas', detail: 'Email ou senha incorretos.' })
    expect(toApiError(error)).toEqual({
      status: 401,
      title: 'Credenciais inválidas',
      detail: 'Email ou senha incorretos.',
    })
  })

  it('takes the first message of each field in a validation problem', () => {
    const error = httpError(400, {
      title: 'One or more validation errors occurred.',
      errors: { email: ['Email inválido.', 'Outro.'], password: ['Curta.'], name: [] },
    })
    expect(toApiError(error).fieldErrors).toEqual({ email: 'Email inválido.', password: 'Curta.' })
  })

  it('falls back to a generic title when the body is not a problem', () => {
    expect(toApiError(httpError(500, 'boom'))).toEqual({
      status: 500,
      title: UNEXPECTED_ERROR_MESSAGE,
      detail: undefined,
    })
  })

  it('treats errors without a response as network failures', () => {
    expect(toApiError(new AxiosError('Network Error', 'ERR_NETWORK'))).toEqual({
      status: 0,
      title: NETWORK_ERROR_MESSAGE,
    })
    expect(toApiError(new Error('x')).status).toBe(0)
  })
})
