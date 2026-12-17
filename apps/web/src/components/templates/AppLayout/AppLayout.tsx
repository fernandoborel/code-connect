import type { ReactNode } from 'react'
import { AppMenu } from '../../organisms/AppMenu'
import type { AppMenuItem } from '../../organisms/AppMenu'

export interface AppLayoutProps {
  authenticated: boolean
  onLogout: () => void
  /** Item do menu da página atual. */
  activeItem?: AppMenuItem
  children: ReactNode
}

/**
 * Layout das telas internas (Feed, Detalhes, Publicar): menu + conteúdo.
 * Desktop: barra lateral de 177px e conteúdo de até 996px numa faixa de 1200px.
 * Mobile/tablet: topo com logo e "Publicar"; o menu vira uma barra fixa no rodapé.
 */
export function AppLayout({ authenticated, onLogout, activeItem, children }: AppLayoutProps) {
  return (
    <div className="min-h-svh bg-page px-4 pb-32 pt-6 md:px-[60px] md:pt-10 lg:px-6 lg:py-14">
      <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-8 lg:flex-row lg:justify-between lg:gap-6">
        <AppMenu authenticated={authenticated} onLogout={onLogout} active={activeItem} />
        <main className="flex w-full min-w-0 flex-col gap-10 lg:max-w-[996px]">{children}</main>
      </div>
    </div>
  )
}
