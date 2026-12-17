export interface BackgroundSymbolProps {
  /** Posição e tamanho (proporção do Figma: 407×486). */
  className?: string
}

const layers = [
  { src: '/symbol/symbol-1.svg', inset: 'inset-[25.85%_44.09%_0_0]' },
  { src: '/symbol/symbol-2.svg', inset: 'inset-[0_0.02%_25.85%_44.09%]' },
]

/** Símbolo decorativo (elos) usado no fundo das telas, com 30% de opacidade. */
export function BackgroundSymbol({ className = '' }: BackgroundSymbolProps) {
  return (
    <div aria-hidden="true" className={`pointer-events-none overflow-clip opacity-30 ${className}`}>
      {layers.map(({ src, inset }) => (
        <div key={src} className={`absolute ${inset}`}>
          <img src={src} alt="" className="absolute inset-0 block size-full max-w-none" />
        </div>
      ))}
    </div>
  )
}
