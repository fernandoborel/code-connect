import type { ButtonHTMLAttributes } from 'react'

export interface SocialButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /** Ícone do provedor (SVG exportado do Figma). */
  iconSrc: string
  /** Dimensões intrínsecas do ícone, para o navegador reservar o espaço (evita layout shift). */
  iconWidth: number
  iconHeight: number
  /** Nome visível abaixo do ícone (ex.: "Github"). */
  name: string
  /** Nome acessível do botão; deve conter o nome visível (WCAG 2.5.3). */
  label: string
}

export function SocialButton({
  iconSrc,
  iconWidth,
  iconHeight,
  name,
  label,
  type = 'button',
  className = '',
  ...props
}: SocialButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      className={`flex cursor-pointer flex-col items-center gap-1 rounded-md p-1 text-[13px]/[19px] text-offwhite transition hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${className}`}
      {...props}
    >
      <span className="flex size-8 items-center justify-center">
        <img src={iconSrc} alt="" width={iconWidth} height={iconHeight} />
      </span>
      <span>{name}</span>
    </button>
  )
}
