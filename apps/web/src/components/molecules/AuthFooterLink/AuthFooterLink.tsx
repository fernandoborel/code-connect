import { Icon } from '../../atoms/Icon'
import type { IconName } from '../../atoms/Icon'
import { TextLink } from '../../atoms/TextLink'

export type AuthFooterLinkLayout = 'stacked' | 'inline'

export interface AuthFooterLinkProps {
  text: string
  linkLabel: string
  /** Rota interna para onde o link navega. */
  to: string
  icon?: IconName
  /**
   * `stacked`: texto acima do link, centralizado (Login).
   * `inline`: texto e link na mesma linha, alinhados à esquerda; empilha em telas pequenas (Cadastro).
   */
  layout?: AuthFooterLinkLayout
  className?: string
}

const layouts: Record<AuthFooterLinkLayout, { wrapper: string; text: string }> = {
  stacked: { wrapper: 'flex flex-col items-center gap-2', text: 'text-base' },
  inline: { wrapper: 'flex flex-col items-start md:flex-row md:items-center md:gap-2', text: 'text-lg/normal' },
}

export function AuthFooterLink({
  text,
  linkLabel,
  to,
  icon,
  layout = 'stacked',
  className = '',
}: AuthFooterLinkProps) {
  const styles = layouts[layout]
  return (
    <div data-layout={layout} className={`${styles.wrapper} ${className}`}>
      <p className={`text-offwhite ${styles.text}`}>{text}</p>
      <TextLink to={to} variant="primary" icon={icon ? <Icon name={icon} /> : undefined}>
        {linkLabel}
      </TextLink>
    </div>
  )
}
