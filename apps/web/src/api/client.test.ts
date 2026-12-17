import { afterEach, describe, expect, it } from 'vitest'
import { api } from './client'
import { mockApi } from './testAdapter'
import { clearToken, getToken, setToken } from './tokenStorage'

describe('api client', () => {
  let restore = () => {}
  afterEach(() => {
    restore()
    clearToken()
  })

  it('uses /api/v1 as the base URL by default', () => {
    expect(api.defaults.baseURL).toBe('/api/v1')
  })

  it('sends no Authorization header without a token', async () => {
    const mock = mockApi(() => ({ status: 200 }))
    restore = mock.restore
    await api.get('/x')
    expect(mock.requests[0].headers.Authorization).toBeUndefined()
  })

  it('attaches the saved token as a Bearer header', async () => {
    setToken('jwt-123', false)
    const mock = mockApi(() => ({ status: 200 }))
    restore = mock.restore
    await api.get('/x')
    expect(mock.requests[0].headers.Authorization).toBe('Bearer jwt-123')
  })

  it('clears the token when an authenticated request returns 401', async () => {
    setToken('expired', true)
    restore = mockApi(() => ({ status: 401 })).restore
    await expect(api.get('/users/me')).rejects.toMatchObject({ response: { status: 401 } })
    expect(getToken()).toBeNull()
  })

  it('keeps the token on other errors', async () => {
    setToken('jwt', true)
    restore = mockApi(() => ({ status: 500 })).restore
    await expect(api.get('/x')).rejects.toBeTruthy()
    expect(getToken()).toBe('jwt')
  })
})
