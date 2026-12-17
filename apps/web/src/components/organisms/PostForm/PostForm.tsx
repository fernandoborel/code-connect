import { useId, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { Button } from '../../atoms/Button'
import { Icon } from '../../atoms/Icon'
import { PostThumbnail } from '../../atoms/PostThumbnail'
import { Tag } from '../../atoms/Tag'
import { FormField } from '../../molecules/FormField'
import { ImagePicker } from '../../molecules/ImagePicker'
import { TextareaField } from '../../molecules/TextareaField'

export interface PostFormValues {
  title: string
  description: string
  code: string
  tags: string[]
  thumbnail: File | null
}

export type PostFormField = 'title' | 'description' | 'code' | 'tags' | 'thumbnail'

export type PostFormErrors = Partial<Record<PostFormField, string>>

export interface PostFormProps {
  onSubmit: (values: PostFormValues) => void | Promise<void>
  onDiscard: () => void
  submitting?: boolean
  serverError?: string
  /** Erros por campo vindos do servidor; os erros de validação local têm prioridade. */
  fieldErrors?: PostFormErrors
}

export const MAX_TAGS = 5
export { MAX_IMAGE_BYTES } from '../../molecules/ImagePicker'

function validate({ title, description, tags }: PostFormValues): PostFormErrors {
  const errors: PostFormErrors = {}
  if (!title.trim()) errors.title = 'Informe o nome do projeto.'
  if (!description.trim()) errors.description = 'Descreva o projeto.'
  if (tags.length === 0) errors.tags = 'Adicione pelo menos uma tag.'
  return errors
}

/** Formulário "Novo projeto" (tela Publicar): imagem com pré-visualização, dados do projeto e tags. */
export function PostForm({ onSubmit, onDiscard, submitting = false, serverError, fieldErrors }: PostFormProps) {
  const titleId = useId()
  const tagsHintId = useId()
  const [values, setValues] = useState<PostFormValues>({
    title: '',
    description: '',
    code: '',
    tags: [],
    thumbnail: null,
  })
  const [tagInput, setTagInput] = useState('')
  const [errors, setErrors] = useState<PostFormErrors>({})

  function addTag(raw: string) {
    const tag = raw.trim().replace(/,+$/, '').trim()
    setTagInput('')
    if (!tag) return values.tags
    if (values.tags.some((t) => t.toLowerCase() === tag.toLowerCase())) return values.tags
    if (values.tags.length >= MAX_TAGS) {
      setErrors((e) => ({ ...e, tags: `Use no máximo ${MAX_TAGS} tags.` }))
      return values.tags
    }
    const tags = [...values.tags, tag]
    setValues((v) => ({ ...v, tags }))
    setErrors((e) => ({ ...e, tags: undefined }))
    return tags
  }

  function handleTagKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault()
      addTag(tagInput)
    } else if (event.key === 'Backspace' && !tagInput && values.tags.length > 0) {
      setValues((v) => ({ ...v, tags: v.tags.slice(0, -1) }))
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    // Uma tag digitada e ainda não confirmada com Enter também conta.
    const tags = tagInput.trim() ? addTag(tagInput) : values.tags
    const next = { ...values, tags }
    const nextErrors = validate(next)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length === 0) {
      void onSubmit({ ...next, title: next.title.trim(), description: next.description.trim() })
    }
  }

  const error = (field: PostFormField) => errors[field] ?? fieldErrors?.[field]

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      aria-labelledby={titleId}
      aria-busy={submitting}
      className="flex flex-col gap-6 rounded-lg bg-card p-4 md:p-8 lg:flex-row"
    >
      <ImagePicker
        className="lg:w-[486px] lg:shrink-0"
        value={values.thumbnail}
        onChange={(thumbnail) => setValues((v) => ({ ...v, thumbnail }))}
        error={fieldErrors?.thumbnail}
        renderPreview={(preview) => (
          <PostThumbnail
            src={preview}
            alt={values.thumbnail ? `Pré-visualização de ${values.thumbnail.name}` : 'Imagem do projeto'}
            size="details"
            rounded="all"
          />
        )}
      />

      <div className="flex min-w-0 flex-1 flex-col gap-10">
        <h1 id={titleId} className="text-2xl/normal font-semibold text-offwhite">
          Novo projeto
        </h1>

        <div className="flex flex-col gap-6">
          <FormField
            label="Nome do projeto"
            name="title"
            maxLength={120}
            placeholder="React zero to hero"
            value={values.title}
            error={error('title')}
            onChange={(event) => setValues((v) => ({ ...v, title: event.target.value }))}
          />
          <TextareaField
            label="Descrição"
            name="description"
            rows={6}
            maxLength={2000}
            value={values.description}
            error={error('description')}
            onChange={(event) => setValues((v) => ({ ...v, description: event.target.value }))}
          />
          <TextareaField
            label="Código (opcional)"
            name="code"
            rows={6}
            spellCheck={false}
            className="[&_textarea]:font-mono"
            value={values.code}
            error={error('code')}
            onChange={(event) => setValues((v) => ({ ...v, code: event.target.value }))}
          />
          <div className="flex flex-col gap-4">
            <FormField
              label="Tags"
              name="tags"
              placeholder="React"
              value={tagInput}
              error={error('tags')}
              {...(error('tags') ? {} : { 'aria-describedby': tagsHintId })}
              onChange={(event) => setTagInput(event.target.value)}
              onKeyDown={handleTagKeyDown}
            />
            {!error('tags') && (
              <p id={tagsHintId} className="-mt-2 text-xs text-input">
                Pressione Enter para adicionar (até {MAX_TAGS}).
              </p>
            )}
            {values.tags.length > 0 && (
              <ul aria-label="Tags adicionadas" className="flex flex-wrap gap-4">
                {values.tags.map((tag) => (
                  <li key={tag}>
                    <Tag
                      label={tag}
                      removeLabel={`Remover tag ${tag}`}
                      onRemove={() => setValues((v) => ({ ...v, tags: v.tags.filter((t) => t !== tag) }))}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {serverError && (
          <p role="alert" className="text-sm text-danger">
            {serverError}
          </p>
        )}

        <div className="flex flex-col gap-4 sm:flex-row sm:gap-6">
          <div className="flex-1">
            <Button variant="outline" onClick={onDiscard} icon={<Icon name="delete" size={20} />}>
              Descartar
            </Button>
          </div>
          <div className="flex-1">
            <Button type="submit" disabled={submitting} icon={<Icon name="publish" size={20} />}>
              {submitting ? 'Publicando…' : 'Publicar'}
            </Button>
          </div>
        </div>
      </div>
    </form>
  )
}
