import { useId, useState } from 'react'
import type { FormEvent, Ref } from 'react'
import { Button } from '../../atoms/Button'
import { Textarea } from '../../atoms/Textarea'

export interface CommentFormProps {
  /** Nome acessível do campo (ex.: "Escreva um comentário"). */
  label: string
  placeholder?: string
  submitLabel?: string
  /** Retorne `false` para manter o texto (ex.: erro ao enviar). */
  onSubmit: (body: string) => boolean | void | Promise<boolean | void>
  onCancel?: () => void
  submitting?: boolean
  /** Erro vindo do servidor. */
  error?: string
  autoFocus?: boolean
  /** Ref do campo de texto (ex.: para focar o formulário de fora). */
  textareaRef?: Ref<HTMLTextAreaElement>
  className?: string
}

/** Campo para comentar ou responder, com botão de envio (e "Cancelar" nas respostas). */
export function CommentForm({
  label,
  placeholder = 'Escreva aqui…',
  submitLabel = 'Comentar',
  onSubmit,
  onCancel,
  submitting = false,
  error,
  autoFocus,
  textareaRef,
  className = '',
}: CommentFormProps) {
  const id = useId()
  const errorId = `${id}-error`
  const [body, setBody] = useState('')
  const [localError, setLocalError] = useState<string>()
  const message = localError ?? error

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    const text = body.trim()
    if (!text) {
      setLocalError('Escreva um comentário antes de enviar.')
      return
    }
    setLocalError(undefined)
    const result = await onSubmit(text)
    if (result !== false) setBody('')
  }

  return (
    <form noValidate onSubmit={handleSubmit} aria-busy={submitting} className={`flex flex-col gap-2 ${className}`}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Textarea
        id={id}
        ref={textareaRef}
        tone="light"
        rows={3}
        value={body}
        placeholder={placeholder}
        autoFocus={autoFocus}
        invalid={Boolean(message)}
        aria-describedby={message ? errorId : undefined}
        onChange={(event) => setBody(event.target.value)}
      />
      {message && (
        <p id={errorId} role="alert" className="text-sm font-semibold text-card">
          {message}
        </p>
      )}
      <div className="flex justify-end gap-3">
        {onCancel && (
          <div className="w-32">
            <Button variant="outline-card" size="sm" onClick={onCancel}>
              Cancelar
            </Button>
          </div>
        )}
        <div className="w-40">
          <Button type="submit" size="sm" disabled={submitting}>
            {submitting ? 'Enviando…' : submitLabel}
          </Button>
        </div>
      </div>
    </form>
  )
}
