import type { InputHTMLAttributes, ReactNode } from 'react'
import { Icon } from '../Icon'

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode
}

export function Checkbox({ label, className = '', ...props }: CheckboxProps) {
  return (
    <label
      className={`inline-flex cursor-pointer items-center gap-2 text-base text-input ${className}`}
    >
      <span className="relative inline-flex size-6 shrink-0">
        <input
          type="checkbox"
          className="peer size-6 cursor-pointer appearance-none rounded border-2 border-input bg-transparent transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          {...props}
        />
        <Icon
          name="check"
          size={16}
          className="pointer-events-none absolute inset-0 m-auto hidden text-primary peer-checked:block"
        />
      </span>
      {label}
    </label>
  )
}
