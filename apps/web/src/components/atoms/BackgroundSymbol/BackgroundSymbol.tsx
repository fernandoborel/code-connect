export type SymbolTone = 'background' | 'highlight'

export interface BackgroundSymbolProps {
  /**
   * - `background` (padrão): verde petróleo com 30% de opacidade, no fundo das telas;
   * - `highlight`: verde destaque, opaco (ex.: rodapé da página "Sobre nós").
   */
  tone?: SymbolTone
  /** Posição e tamanho (proporção do Figma: 407×486). */
  className?: string
}

const insets = ['inset-[25.85%_44.09%_0_0]', 'inset-[0_0.02%_25.85%_44.09%]']

const tones: Record<SymbolTone, { file: string; className: string }> = {
  background: { file: 'symbol', className: 'opacity-30' },
  highlight: { file: 'symbol-highlight', className: '' },
}

/** Símbolo decorativo (elos) do Code Connect, montado com as camadas exportadas do Figma. */
export function BackgroundSymbol({ tone = 'background', className = '' }: BackgroundSymbolProps) {
  const { file, className: toneClass } = tones[tone]
  return (
    <div aria-hidden="true" className={`pointer-events-none overflow-clip ${toneClass} ${className}`}>
      {insets.map((inset, index) => {
        const src = `/symbol/${file}-${index + 1}.svg`
        return (
          <div key={src} className={`absolute ${inset}`}>
            <img src={src} alt="" className="absolute inset-0 block size-full max-w-none" />
          </div>
        )
      })}
    </div>
  )
}
