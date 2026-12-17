import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useKeyedState } from './useKeyedState'

describe('useKeyedState', () => {
  it('starts with the initial value and stores results by key', () => {
    const { result } = renderHook(() => useKeyedState('a', 'loading'))
    expect(result.current[0]).toBe('loading')
    act(() => result.current[1]('a', 'ready'))
    expect(result.current[0]).toBe('ready')
  })

  it('goes back to the initial value when the key changes, until the new key gets a result', () => {
    const { result, rerender } = renderHook(({ key }) => useKeyedState(key, 'loading'), {
      initialProps: { key: 'a' },
    })
    act(() => result.current[1]('a', 'ready a'))
    rerender({ key: 'b' })
    expect(result.current[0]).toBe('loading')
    act(() => result.current[1]('a', 'stale'))
    expect(result.current[0]).toBe('loading')
    act(() => result.current[1]('b', 'ready b'))
    expect(result.current[0]).toBe('ready b')
  })

  it('updates the current value', () => {
    const { result } = renderHook(() => useKeyedState('a', 1))
    act(() => result.current[2]((n) => n + 1))
    expect(result.current[0]).toBe(2)
  })

  it('keeps stable setters', () => {
    const { result, rerender } = renderHook(({ key }) => useKeyedState(key, 0), { initialProps: { key: 'a' } })
    const [, set, update] = result.current
    rerender({ key: 'b' })
    expect(result.current[1]).toBe(set)
    expect(result.current[2]).toBe(update)
  })
})
