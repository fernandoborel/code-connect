import { Divider } from '../../atoms/Divider'
import { SocialButton } from '../../atoms/SocialButton'

export interface SocialProvider {
  id: string
  /** Nome visível (ex.: "Github"). */
  name: string
  /** Nome acessível do botão (ex.: "Entrar com Github"). */
  label: string
  iconSrc: string
  iconWidth: number
  iconHeight: number
}

export interface SocialLoginProps {
  providers: SocialProvider[]
  onSelect: (providerId: string) => void
  title?: string
  className?: string
}

export function SocialLogin({
  providers,
  onSelect,
  title = 'ou entre com outras contas',
  className = '',
}: SocialLoginProps) {
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <Divider label={title} />
      <ul className="flex justify-center gap-6">
        {providers.map(({ id, ...provider }) => (
          <li key={id}>
            <SocialButton {...provider} onClick={() => onSelect(id)} />
          </li>
        ))}
      </ul>
    </div>
  )
}
