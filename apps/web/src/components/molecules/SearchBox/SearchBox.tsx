import { useId } from 'react'
import { Icon } from '../../atoms/Icon'

export interface SearchBoxProps {
  value: string
  onChange: (value: string) => void
  /** Chamado ao pressionar Enter (ex.: buscar na hora, sem esperar o debounce). */
  onSubmit?: (value: string) => void
  label?: string
  placeholder?: string
  className?: string
}

/** Campo de busca do feed: ícone de lupa + texto, dentro de um landmark `search`. */
export function SearchBox({
  value,
  onChange,
  onSubmit,
  label = 'Buscar posts',
  placeholder = 'Digite o que você procura',
  className = '',
}: SearchBoxProps) {
  const id = useId()
  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit?.(value)
      }}
      className={`flex items-center gap-4 rounded bg-card px-4 py-2 text-muted transition focus-within:ring-2 focus-within:ring-primary ${className}`}
    >
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Icon name="search" className="size-6 shrink-0 md:size-8" />
      <input
        id={id}
        type="search"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="w-full min-w-0 bg-transparent text-lg/normal text-offwhite outline-none placeholder:text-muted md:text-xl/normal"
      />
    </form>
  )
}
