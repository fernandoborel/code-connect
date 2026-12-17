import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { Avatar } from '../../atoms/Avatar'
import { Button } from '../../atoms/Button'
import { Icon } from '../../atoms/Icon'
import { FormField } from '../../molecules/FormField'
import { ImagePicker } from '../../molecules/ImagePicker'
import { TextareaField } from '../../molecules/TextareaField'

export const BIO_MAX_LENGTH = 300
const NAME_MAX_LENGTH = 100
const HANDLE_PATTERN = /^@?[A-Za-z0-9._]{3,30}$/

export interface ProfileFormValues {
  name: string
  /** Sem o `@` e em minúsculas. */
  handle: string
  bio: string
  /** Nova foto escolhida (ou `null`). */
  avatar: File | null
  /** A pessoa pediu para remover a foto atual. */
  removeAvatar: boolean
}

export type ProfileFormField = 'name' | 'handle' | 'bio' | 'avatar'

export type ProfileFormErrors = Partial<Record<ProfileFormField, string>>

export interface ProfileFormProps {
  /** Dados atuais do perfil. */
  initial: { name: string; handle: string; bio: string | null; avatarUrl: string | null }
  onSubmit: (values: ProfileFormValues) => void | Promise<void>
  onDiscard: () => void
  submitting?: boolean
  serverError?: string
  /** Erros por campo vindos do servidor (ex.: 409 no handle); os de validação local têm prioridade. */
  fieldErrors?: ProfileFormErrors
}

function validate({ name, handle, bio }: Pick<ProfileFormValues, 'name' | 'handle' | 'bio'>): ProfileFormErrors {
  const errors: ProfileFormErrors = {}
  if (!name.trim()) errors.name = 'Informe o seu nome.'
  if (!HANDLE_PATTERN.test(handle.trim())) {
    errors.handle = 'Use de 3 a 30 caracteres: letras, números, ponto ou sublinhado.'
  }
  if (bio.length > BIO_MAX_LENGTH) errors.bio = `A bio pode ter no máximo ${BIO_MAX_LENGTH} caracteres.`
  return errors
}

/** Formulário "Editar perfil": foto (com pré-visualização), nome, @handle e bio. */
export function ProfileForm({
  initial,
  onSubmit,
  onDiscard,
  submitting = false,
  serverError,
  fieldErrors,
}: ProfileFormProps) {
  const titleId = useId()
  const bioCounterId = useId()
  const [name, setName] = useState(initial.name)
  const [handle, setHandle] = useState(initial.handle)
  const [bio, setBio] = useState(initial.bio ?? '')
  const [avatar, setAvatar] = useState<File | null>(null)
  const [removeAvatar, setRemoveAvatar] = useState(false)
  const [errors, setErrors] = useState<ProfileFormErrors>({})

  const currentAvatar = removeAvatar ? null : initial.avatarUrl

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    const nextErrors = validate({ name, handle, bio })
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return
    void onSubmit({
      name: name.trim(),
      handle: handle.trim().replace(/^@/, '').toLowerCase(),
      bio: bio.trim(),
      avatar,
      removeAvatar: removeAvatar && !avatar,
    })
  }

  const error = (field: ProfileFormField) => errors[field] ?? fieldErrors?.[field]

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      aria-labelledby={titleId}
      aria-busy={submitting}
      className="flex flex-col gap-8 rounded-lg bg-card p-4 md:p-8 lg:flex-row"
    >
      <div className="flex flex-col items-center gap-4 lg:w-64 lg:shrink-0">
        <ImagePicker
          className="w-full"
          value={avatar}
          onChange={(file) => {
            setAvatar(file)
            setErrors((e) => ({ ...e, avatar: undefined }))
          }}
          error={fieldErrors?.avatar}
          chooseLabel={currentAvatar ? 'Trocar foto' : 'Carregar foto'}
          changeLabel="Trocar foto"
          removeLabel={(fileName) => `Descartar foto ${fileName}`}
          renderPreview={(preview) => (
            <Avatar
              name={name || initial.name}
              src={preview ?? currentAvatar}
              variant="profile"
              className="self-center"
            />
          )}
        />
        {!avatar && currentAvatar && (
          <div className="w-full">
            <Button variant="ghost" size="sm" onClick={() => setRemoveAvatar(true)} icon={<Icon name="delete" size={20} />}>
              Remover foto
            </Button>
          </div>
        )}
        {!avatar && removeAvatar && (
          <p className="flex items-center gap-2 text-base/normal text-input">
            A foto será removida ao salvar.
            <button
              type="button"
              onClick={() => setRemoveAvatar(false)}
              className="cursor-pointer rounded font-semibold underline underline-offset-2 hover:text-offwhite focus-visible:outline-2 focus-visible:outline-primary"
            >
              Desfazer
            </button>
          </p>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-10">
        <h1 id={titleId} className="text-2xl/normal font-semibold text-offwhite">
          Editar perfil
        </h1>

        <div className="flex flex-col gap-6">
          <FormField
            label="Nome"
            name="name"
            autoComplete="name"
            maxLength={NAME_MAX_LENGTH}
            value={name}
            error={error('name')}
            onChange={(event) => setName(event.target.value)}
          />
          <FormField
            label="@handle"
            name="handle"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={31}
            placeholder="julio"
            value={handle}
            error={error('handle')}
            onChange={(event) => setHandle(event.target.value)}
          />
          <div className="flex flex-col gap-1">
            <TextareaField
              label="Bio"
              name="bio"
              rows={5}
              maxLength={BIO_MAX_LENGTH}
              placeholder="Conte um pouco sobre você"
              value={bio}
              error={error('bio')}
              {...(error('bio') ? {} : { 'aria-describedby': bioCounterId })}
              onChange={(event) => setBio(event.target.value)}
            />
            <p id={bioCounterId} className="self-end text-xs text-input">
              {bio.length}/{BIO_MAX_LENGTH}
            </p>
          </div>
        </div>

        {serverError && (
          <p role="alert" className="text-sm text-danger">
            {serverError}
          </p>
        )}

        <div className="flex flex-col gap-4 sm:flex-row sm:gap-6">
          <div className="flex-1">
            <Button variant="outline" onClick={onDiscard} icon={<Icon name="close" size={20} />}>
              Descartar
            </Button>
          </div>
          <div className="flex-1">
            <Button type="submit" disabled={submitting} icon={<Icon name="check" size={20} />}>
              {submitting ? 'Salvando…' : 'Salvar'}
            </Button>
          </div>
        </div>
      </div>
    </form>
  )
}
