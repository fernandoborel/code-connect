import { Link } from 'react-router'
import { Icon } from '../../atoms/Icon'
import type { IconName } from '../../atoms/Icon'

export interface ActionCounterProps {
  icon: IconName
  /** Ação, para o nome acessível (ex.: "Curtir"). O contador é anexado: "Curtir: 12". */
  label: string
  count?: number
  /** Estado de alternância (ex.: curtido); vira `aria-pressed` e destaca em verde. */
  pressed?: boolean
  onClick?: () => void
  /** Rota interna: renderiza um link em vez de botão (ex.: login para quem não está logado). */
  to?: string
  /** `state` do react-router enviado junto com `to`. */
  state?: unknown
  className?: string
}

/** Ícone com contador embaixo (curtir, compartilhar, comentar). */
export function ActionCounter({
  icon,
  label,
  count,
  pressed,
  onClick,
  to,
  state,
  className = '',
}: ActionCounterProps) {
  const name = count === undefined ? label : `${label}: ${count}`
  const classes = `flex min-w-8 cursor-pointer flex-col items-center rounded transition hover:text-offwhite focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
    pressed ? 'text-primary' : 'text-input'
  } ${className}`
  const content = (
    <>
      <Icon name={icon} />
      {count !== undefined && <span className="text-base/normal">{count}</span>}
    </>
  )

  if (to !== undefined) {
    return (
      <Link to={to} state={state} aria-label={name} className={classes}>
        {content}
      </Link>
    )
  }

  return (
    <button type="button" aria-label={name} aria-pressed={pressed} onClick={onClick} className={classes}>
      {content}
    </button>
  )
}
