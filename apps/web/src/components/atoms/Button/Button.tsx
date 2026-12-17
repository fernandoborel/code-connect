import type { ButtonHTMLAttributes, ReactNode } from 'react'

export type ButtonVariant = 'primary' | 'outline' | 'outline-card' | 'ghost'

export type ButtonSize = 'md' | 'sm'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  /** `md` (padrão, 18px) ou `sm` (16px, mais baixo — ex.: formulário de comentário). */
  size?: ButtonSize
  icon?: ReactNode
}

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-ink hover:brightness-95 active:brightness-90',
  /** Borda e texto em destaque (ex.: "Descartar"). */
  outline: 'border border-primary text-primary hover:bg-primary/10',
  /** Contornado escuro, para fundos cinza (ex.: "Cancelar" nos comentários). */
  'outline-card': 'border border-card text-card hover:bg-card/10',
  /** Borda e texto neutros (ex.: "Carregar imagem"). */
  ghost: 'border border-input text-input hover:bg-input/10',
}

const sizes: Record<ButtonSize, string> = {
  md: 'px-4 py-3 text-lg',
  sm: 'px-4 py-2 text-base',
}

export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  type = 'button',
  className = '',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60 ${sizes[size]} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
      {icon}
    </button>
  )
}
