import { useId, useState } from 'react'
import type { Ref } from 'react'
import { Link } from 'react-router'
import { Button } from '../../atoms/Button'
import { CommentForm } from '../../molecules/CommentForm'
import { CommentItem } from '../../molecules/CommentItem'

export interface CommentData {
  id: string
  author: { name: string; handle: string }
  body: string
}

export interface CommentThreadData extends CommentData {
  replies: CommentData[]
}

export interface CommentSectionProps {
  comments: CommentThreadData[]
  /** Sem sessão, os formulários dão lugar a um convite para entrar. */
  authenticated: boolean
  /** `state` enviado para a tela de login (para voltar a este post depois). */
  loginState?: unknown
  /**
   * Envia um comentário (`parentId` = comentário raiz, nas respostas).
   * Resolve com uma mensagem de erro, ou sem valor em caso de sucesso.
   */
  onSubmit: (body: string, parentId?: string) => Promise<string | void>
  loading?: boolean
  loadError?: string
  hasMore?: boolean
  onLoadMore?: () => void
  loadingMore?: boolean
  /** Campo do novo comentário (para focar a partir do ícone de comentários do card). */
  formRef?: Ref<HTMLTextAreaElement>
  className?: string
}

const ROOT = 'root'

const textButton =
  'cursor-pointer rounded text-card transition hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-card'

/** Seção "Comentários" do post: novo comentário, threads com respostas (1 nível) e "Ver/Ocultar respostas". */
export function CommentSection({
  comments,
  authenticated,
  loginState,
  onSubmit,
  loading = false,
  loadError,
  hasMore = false,
  onLoadMore,
  loadingMore = false,
  formRef,
  className = '',
}: CommentSectionProps) {
  const titleId = useId()
  const [replyingTo, setReplyingTo] = useState<string | null>(null)
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set())
  const [pending, setPending] = useState<string | null>(null)
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({})

  async function submit(target: string, body: string, parentId?: string) {
    setPending(target)
    setErrors((current) => ({ ...current, [target]: undefined }))
    const error = await onSubmit(body, parentId)
    setPending(null)
    if (error) {
      setErrors((current) => ({ ...current, [target]: error }))
      return false
    }
    if (parentId) {
      setReplyingTo(null)
      setExpanded((current) => new Set(current).add(parentId))
    }
    return true
  }

  function toggle(threadId: string) {
    setExpanded((current) => {
      const next = new Set(current)
      if (next.has(threadId)) next.delete(threadId)
      else next.add(threadId)
      return next
    })
  }

  function replyButton(thread: CommentThreadData) {
    if (!authenticated) return null
    return (
      <button
        type="button"
        onClick={() => setReplyingTo(thread.id)}
        className={`text-base/normal font-semibold ${textButton}`}
      >
        Responder
      </button>
    )
  }

  return (
    <section
      id="comentarios"
      aria-labelledby={titleId}
      className={`flex scroll-mt-6 flex-col gap-6 rounded-lg bg-input px-4 py-8 md:px-8 ${className}`}
    >
      <h2 id={titleId} className="text-xl/normal font-semibold text-card">
        Comentários
      </h2>

      {authenticated ? (
        <CommentForm
          label="Escreva um comentário"
          placeholder="Escreva um comentário…"
          onSubmit={(body) => submit(ROOT, body)}
          submitting={pending === ROOT}
          error={errors[ROOT]}
          textareaRef={formRef}
        />
      ) : (
        <p className="text-base/normal text-card">
          Quer participar da conversa?{' '}
          <Link to="/login" state={loginState} className={`font-semibold underline ${textButton}`}>
            Entre para comentar
          </Link>
        </p>
      )}

      {loading && <p className="text-base text-card">Carregando comentários…</p>}
      {loadError && (
        <p role="alert" className="text-base font-semibold text-card">
          {loadError}
        </p>
      )}
      {!loading && !loadError && comments.length === 0 && (
        <p className="text-base text-card">Nenhum comentário ainda. Que tal começar a conversa?</p>
      )}

      {comments.length > 0 && (
        <ol className="flex flex-col gap-4">
          {comments.map((thread) => {
            const repliesId = `${titleId}-${thread.id}-replies`
            const open = expanded.has(thread.id)
            return (
              <li key={thread.id} className="flex flex-col gap-4 border-t border-card/40 pt-4 first:border-t-0 first:pt-0">
                <CommentItem author={thread.author} body={thread.body}>
                  {replyButton(thread)}
                  {thread.replies.length > 0 && (
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-controls={repliesId}
                      onClick={() => toggle(thread.id)}
                      className={`flex items-center gap-2 text-xs/normal ${textButton}`}
                    >
                      <span aria-hidden="true" className="h-px w-8 bg-card" />
                      {open ? 'Ocultar respostas' : `Ver respostas (${thread.replies.length})`}
                    </button>
                  )}
                </CommentItem>

                {open && (
                  <ul id={repliesId} aria-label={`Respostas a @${thread.author.handle}`} className="flex flex-col gap-4 pl-10">
                    {thread.replies.map((reply) => (
                      <li key={reply.id}>
                        <CommentItem author={reply.author} body={reply.body}>
                          {replyButton(thread)}
                        </CommentItem>
                      </li>
                    ))}
                  </ul>
                )}

                {replyingTo === thread.id && (
                  <CommentForm
                    className="pl-10"
                    label={`Responder @${thread.author.handle}`}
                    placeholder="Escreva sua resposta…"
                    submitLabel="Responder"
                    autoFocus
                    onSubmit={(body) => submit(thread.id, body, thread.id)}
                    onCancel={() => setReplyingTo(null)}
                    submitting={pending === thread.id}
                    error={errors[thread.id]}
                  />
                )}
              </li>
            )
          })}
        </ol>
      )}

      {hasMore && onLoadMore && (
        <div className="self-center">
          <Button variant="outline-card" size="sm" onClick={onLoadMore} disabled={loadingMore}>
            {loadingMore ? 'Carregando…' : 'Carregar mais comentários'}
          </Button>
        </div>
      )}
    </section>
  )
}
