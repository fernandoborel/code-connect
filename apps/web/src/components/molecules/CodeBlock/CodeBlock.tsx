import { useId } from 'react'

export interface CodeBlockProps {
  code: string
  title?: string
  className?: string
}

/** "Código:" + trecho em fonte mono, com rolagem horizontal (componente "card_code_editor" dos detalhes). */
export function CodeBlock({ code, title = 'Código:', className = '' }: CodeBlockProps) {
  const titleId = useId()
  return (
    <section aria-labelledby={titleId} className={`flex flex-col gap-2 ${className}`}>
      <h2 id={titleId} className="text-xl/normal font-semibold text-input">
        {title}
      </h2>
      {/* tabIndex: a região rolável precisa ser alcançável por teclado. */}
      <pre
        tabIndex={0}
        aria-labelledby={titleId}
        className="overflow-x-auto rounded-lg bg-card p-4 font-mono text-base text-muted shadow-editor focus-visible:outline-2 focus-visible:outline-primary"
      >
        <code>{code}</code>
      </pre>
    </section>
  )
}
