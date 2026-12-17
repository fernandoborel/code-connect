import type { SocialProvider } from '../molecules/SocialLogin'

/** Provedores de login social exibidos nas telas de autenticação (Login e Cadastro). */
export const socialProviders: SocialProvider[] = [
  {
    id: 'github',
    name: 'Github',
    label: 'Entrar com Github',
    iconSrc: '/github.svg',
    iconWidth: 33,
    iconHeight: 32,
  },
  {
    id: 'gmail',
    name: 'Gmail',
    label: 'Entrar com Gmail',
    iconSrc: '/gmail.svg',
    iconWidth: 28,
    iconHeight: 28,
  },
]
