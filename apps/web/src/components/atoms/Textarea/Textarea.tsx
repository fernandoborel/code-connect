import type { Ref, TextareaHTMLAttributes } from 'react'

export type TextareaTone = 'input' | 'light'

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean
  /** `input`: cinza como o Input (formulários); `light`: claro, para fundos cinza (comentários). */
  tone?: TextareaTone
  ref?: Ref<HTMLTextAreaElement>
}

const tones: Record<TextareaTone, string> = {
  input: 'bg-input placeholder:text-card',
  light: 'bg-offwhite placeholder:text-card/70',
}

/** Campo de texto multilinha com o mesmo visual do Input. */
export function Textarea({ invalid = false, tone = 'input', rows = 5, className = '', ...props }: TextareaProps) {
  return (
    <textarea
      rows={rows}
      aria-invalid={invalid || undefined}
      className={`w-full resize-y rounded px-4 py-2 text-base/normal text-card outline-none transition focus-visible:ring-2 focus-visible:ring-primary ${tones[tone]} ${invalid ? 'ring-2 ring-danger' : ''} ${className}`}
      {...props}
    />
  )
}
