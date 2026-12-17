import type { InputHTMLAttributes, Ref } from 'react'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean
  ref?: Ref<HTMLInputElement>
}

export function Input({ invalid = false, className = '', ...props }: InputProps) {
  return (
    <input
      aria-invalid={invalid || undefined}
      className={`w-full rounded bg-input px-4 py-2 text-base text-card outline-none transition placeholder:text-card focus-visible:ring-2 focus-visible:ring-primary ${invalid ? 'ring-2 ring-danger' : ''} ${className}`}
      {...props}
    />
  )
}
