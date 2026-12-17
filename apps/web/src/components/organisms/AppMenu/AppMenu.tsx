import { Link } from 'react-router'
import { Logo } from '../../atoms/Logo'
import { TextLink } from '../../atoms/TextLink'
import { MenuItem } from '../../molecules/MenuItem'

export type AppMenuItem = 'feed' | 'publicar' | 'perfil' | 'sobre'

export interface AppMenuProps {
  /** Alterna o último item entre "Login" e "Sair". */
  authenticated: boolean
  onLogout: () => void
  active?: AppMenuItem
  className?: string
}

/**
 * Menu do app. Uma única navegação, com dois arranjos:
 * - `lg`+: barra lateral (logo, "Publicar" e itens empilhados) — "Menu desktop" do Figma;
 * - abaixo de `lg`: logo + "Publicar" no topo e os itens fixos numa barra inferior — "Menu mobile".
 */
export function AppMenu({ authenticated, onLogout, active, className = '' }: AppMenuProps) {
  return (
    <aside
      className={`flex items-center justify-between gap-4 lg:w-[177px] lg:shrink-0 lg:flex-col lg:justify-start lg:gap-20 lg:self-stretch lg:rounded-lg lg:bg-card lg:px-4 lg:py-10 ${className}`}
    >
      <Link
        to="/"
        aria-label="Code Connect, ir para o feed"
        className="rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
      >
        <Logo label="Code Connect" />
      </Link>

      <div className="flex items-center lg:w-full lg:flex-col lg:gap-10">
        <TextLink
          to="/publicar"
          variant="button"
          aria-current={active === 'publicar' ? 'page' : undefined}
          className="px-6 py-2 lg:w-full lg:px-4 lg:py-3"
        >
          Publicar
        </TextLink>

        <nav
          aria-label="Menu principal"
          className="fixed inset-x-0 bottom-0 z-20 border-t border-page bg-card px-2 py-3 md:py-5 lg:static lg:w-full lg:border-0 lg:bg-transparent lg:p-0"
        >
          <ul className="grid grid-cols-4 lg:flex lg:flex-col lg:items-stretch lg:gap-10">
            <li>
              <MenuItem icon="feed" label="Feed" to="/" active={active === 'feed'} />
            </li>
            <li>
              <MenuItem icon="account" label="Perfil" to="/perfil" active={active === 'perfil'} />
            </li>
            <li>
              <MenuItem icon="info" label="Sobre nós" to="/sobre" active={active === 'sobre'} />
            </li>
            <li>
              {authenticated ? (
                <MenuItem icon="logout" label="Sair" onClick={onLogout} />
              ) : (
                <MenuItem icon="login" label="Login" to="/login" />
              )}
            </li>
          </ul>
        </nav>
      </div>
    </aside>
  )
}
