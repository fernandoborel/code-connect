import { Link } from 'react-router'
import { Icon } from '../../atoms/Icon'
import type { IconName } from '../../atoms/Icon'

export interface MenuItemProps {
  icon: IconName
  label: string
  /** Rota interna; sem `to`, o item é um botão (`onClick`). */
  to?: string
  onClick?: () => void
  /** Página atual (`aria-current="page"`, texto claro). */
  active?: boolean
  /** Ainda não disponível: mostra o item apagado, sem interação. */
  disabled?: boolean
  className?: string
}

/**
 * Item do menu: ícone em cima, rótulo embaixo.
 * Na barra inferior (mobile/tablet) fica menor; na barra lateral (lg) usa os tamanhos do Figma.
 */
export function MenuItem({ icon, label, to, onClick, active = false, disabled = false, className = '' }: MenuItemProps) {
  const classes = `flex flex-col items-center justify-center gap-1 rounded-lg px-2 py-2 text-center text-base/normal transition lg:gap-2 lg:px-4 lg:text-xl/normal ${className}`
  const content = (
    <>
      <Icon name={icon} className="size-6 lg:size-8" />
      <span>{label}</span>
    </>
  )

  if (disabled) {
    return (
      <span title="Em breve" className={`cursor-not-allowed text-input/60 ${classes}`}>
        {content}
        <span className="sr-only">(em breve)</span>
      </span>
    )
  }

  const interactive = `cursor-pointer hover:text-offwhite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
    active ? 'text-offwhite' : 'text-input'
  } ${classes}`

  if (to !== undefined) {
    return (
      <Link to={to} aria-current={active ? 'page' : undefined} className={interactive}>
        {content}
      </Link>
    )
  }

  return (
    <button type="button" onClick={onClick} className={`w-full ${interactive}`}>
      {content}
    </button>
  )
}
