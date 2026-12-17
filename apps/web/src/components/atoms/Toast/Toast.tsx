export interface ToastProps {
  /** Mensagem atual; vazia esconde o aviso (a região viva continua no DOM para ser anunciada). */
  message?: string | null
  className?: string
}

/** Aviso curto e flutuante (ex.: "Link copiado!"), anunciado por leitores de tela. */
export function Toast({ message, className = '' }: ToastProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none fixed inset-x-0 bottom-28 z-30 flex justify-center px-4 lg:bottom-8 ${className}`}
    >
      {message && (
        <p className="rounded-lg bg-offwhite px-4 py-2 text-base/normal font-semibold text-card shadow-editor">
          {message}
        </p>
      )}
    </div>
  )
}
