import { useRef } from 'react'
import type { KeyboardEvent } from 'react'

export interface TabItem<T extends string> {
  value: T
  label: string
}

export interface TabsProps<T extends string> {
  /** Nome acessível do grupo de abas. */
  label: string
  items: TabItem<T>[]
  value: T
  onChange: (value: T) => void
  className?: string
}

/** Abas (ex.: Recentes / Populares). Setas ←/→, Home e End trocam de aba, como no padrão ARIA. */
export function Tabs<T extends string>({ label, items, value, onChange, className = '' }: TabsProps<T>) {
  const refs = useRef<Array<HTMLButtonElement | null>>([])

  function handleKeyDown(event: KeyboardEvent, index: number) {
    const last = items.length - 1
    const next =
      event.key === 'ArrowRight' ? (index === last ? 0 : index + 1)
      : event.key === 'ArrowLeft' ? (index === 0 ? last : index - 1)
      : event.key === 'Home' ? 0
      : event.key === 'End' ? last
      : null
    if (next === null) return
    event.preventDefault()
    onChange(items[next].value)
    refs.current[next]?.focus()
  }

  return (
    <div role="tablist" aria-label={label} className={`flex justify-center gap-6 ${className}`}>
      {items.map((item, index) => {
        const selected = item.value === value
        return (
          <button
            key={item.value}
            ref={(el) => {
              refs.current[index] = el
            }}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(item.value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={`cursor-pointer rounded px-1 text-xl/normal transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
              selected ? 'font-semibold text-primary underline underline-offset-4' : 'text-input hover:text-offwhite'
            }`}
          >
            {item.label}
          </button>
        )
      })}
    </div>
  )
}
