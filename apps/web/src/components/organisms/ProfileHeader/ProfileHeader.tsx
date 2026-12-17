import { Avatar } from '../../atoms/Avatar'
import { Button } from '../../atoms/Button'
import { Divider } from '../../atoms/Divider'
import { TextLink } from '../../atoms/TextLink'
import { ProfileStats } from '../../molecules/ProfileStats'

export interface ProfileHeaderData {
  name: string
  /** Apelido sem o `@`. */
  handle: string
  bio: string | null
  avatarUrl: string | null
  postsCount: number
  connectionsCount: number
}

export interface ProfileHeaderProps {
  profile: ProfileHeaderData
  /** Perfil da pessoa logada: troca "Seguir" por "Editar perfil". */
  isOwner: boolean
  /** Rota da edição do perfil (padrão `/perfil/editar`). */
  editTo?: string
  className?: string
}

/**
 * Cabeçalho do perfil (componente "Perfil" do Figma): foto, @handle com a ação, nome, bio e
 * contadores, com um divisor embaixo. No mobile a foto fica centralizada acima; a partir de `md`, ao lado.
 */
export function ProfileHeader({ profile, isOwner, editTo = '/perfil/editar', className = '' }: ProfileHeaderProps) {
  return (
    <header className={`flex flex-col gap-10 md:p-4 ${className}`}>
      <div className="flex flex-col items-center gap-6 md:flex-row">
        <Avatar name={profile.name} src={profile.avatarUrl} variant="profile" />

        <div className="flex w-full min-w-0 flex-col gap-6 lg:gap-8">
          <div className="flex items-center justify-center gap-8 md:justify-start">
            <p className="text-xl/normal font-semibold text-input [overflow-wrap:anywhere]">@{profile.handle}</p>
            <div className="w-fit shrink-0">
              {isOwner ? (
                <TextLink to={editTo} variant="button-ghost">
                  Editar perfil
                </TextLink>
              ) : (
                // Seguir ainda não existe na API: o botão aparece como no Figma, desabilitado.
                <Button variant="ghost" disabled title="Em breve">
                  Seguir
                  <span className="sr-only">(em breve)</span>
                </Button>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <h1 className="text-2xl/normal font-semibold text-primary [overflow-wrap:anywhere]">{profile.name}</h1>
            {profile.bio && (
              <p className="whitespace-pre-line text-lg/normal text-input [overflow-wrap:anywhere]">{profile.bio}</p>
            )}
            <ProfileStats postsCount={profile.postsCount} connectionsCount={profile.connectionsCount} />
          </div>
        </div>
      </div>
      <Divider className="border-input/40" />
    </header>
  )
}
