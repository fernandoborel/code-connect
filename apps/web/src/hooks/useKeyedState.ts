import { useCallback, useState } from 'react'

/**
 * Estado que pertence a uma chave (ex.: a busca ou o id carregado). Quando a chave muda,
 * o valor volta a `initial` sem precisar de `setState` dentro de um efeito; `set` grava o
 * resultado de uma chave (ex.: quando a requisição dela termina) e `update` altera o valor atual.
 *
 * `initial` deve ser estável (constante de módulo).
 */
export function useKeyedState<T>(key: string, initial: T) {
  const [entry, setEntry] = useState<{ key: string; value: T }>({ key, value: initial })
  const value = entry.key === key ? entry.value : initial
  const set = useCallback((forKey: string, next: T) => setEntry({ key: forKey, value: next }), [])
  const update = useCallback((change: (current: T) => T) => setEntry((e) => ({ ...e, value: change(e.value) })), [])
  return [value, set, update] as const
}
