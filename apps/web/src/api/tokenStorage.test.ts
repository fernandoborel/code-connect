import { afterEach, describe, expect, it } from 'vitest'
import { clearToken, getToken, setToken } from './tokenStorage'

describe('tokenStorage', () => {
  afterEach(() => clearToken())

  it('returns null when there is no token', () => {
    expect(getToken()).toBeNull()
  })

  it('persists in localStorage when remember is true', () => {
    setToken('abc', true)
    expect(localStorage.getItem('code-connect.accessToken')).toBe('abc')
    expect(sessionStorage.getItem('code-connect.accessToken')).toBeNull()
    expect(getToken()).toBe('abc')
  })

  it('persists in sessionStorage when remember is false', () => {
    setToken('abc', false)
    expect(sessionStorage.getItem('code-connect.accessToken')).toBe('abc')
    expect(localStorage.getItem('code-connect.accessToken')).toBeNull()
    expect(getToken()).toBe('abc')
  })

  it('replaces a token saved in the other storage', () => {
    setToken('old', true)
    setToken('new', false)
    expect(localStorage.getItem('code-connect.accessToken')).toBeNull()
    expect(getToken()).toBe('new')
  })

  it('clears both storages', () => {
    setToken('abc', true)
    clearToken()
    expect(getToken()).toBeNull()
  })
})
