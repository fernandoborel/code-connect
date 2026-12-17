import type { AnchorHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router'

export type TextLinkVariant = 'underline' | 'primary' | 'button' | 'button-ghost'

export interface TextLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  variant?: TextLinkVariant
  icon?: ReactNode
  /** Rota interna: quando informada, navega pelo react-router (sem recarregar a página). */
  to?: string
}

const variants: Record<TextLinkVariant, string> = {
  underline: 'text-base text-offwhite underline underline-offset-2 hover:text-primary',
  primary: 'text-lg/normal text-primary hover:brightness-110',
  /** Link com cara de botão contornado (ex.: "Publicar" do menu). */
  button:
    'justify-center rounded-lg border border-primary px-4 py-3 text-lg/normal text-primary hover:bg-primary/10 lg:text-xl/normal',
  /** Link com cara de botão neutro, como o `Button variant="ghost"` (ex.: "Editar perfil"). */
  'button-ghost':
    'justify-center rounded-lg border border-input px-4 py-3 text-lg/normal font-semibold text-input hover:bg-input/10',
}

export function TextLink({
  variant = 'underline',
  icon,
  to,
  className = '',
  children,
  ...props
}: TextLinkProps) {
  const classes = `inline-flex items-center gap-3 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${variants[variant]} ${className}`
  const content = (
    <>
      {children}
      {icon}
    </>
  )

  if (to !== undefined) {
    return (
      <Link to={to} className={classes} {...props}>
        {content}
      </Link>
    )
  }

  return (
    <a className={classes} {...props}>
      {content}
    </a>
  )
}
