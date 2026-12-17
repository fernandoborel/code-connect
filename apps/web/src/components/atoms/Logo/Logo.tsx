export interface LogoProps {
  label?: string
  className?: string
}

const layers = [
  { src: '/logo/logo-1.svg', inset: 'inset-[35.48%_88.04%_6.09%_0]' },
  { src: '/logo/logo-2.svg', inset: 'inset-[15.11%_78.6%_26.47%_9.43%]' },
  { src: '/logo/logo-3.svg', inset: 'inset-[0_0_0_26.88%]' },
]

/**
 * Logo "code connect" (símbolo + marca), composto pelas camadas exportadas do Figma
 * nas mesmas posições do componente original (127×40).
 */
export function Logo({ label = 'Code Connect', className = '' }: LogoProps) {
  return (
    <div
      role="img"
      aria-label={label}
      className={`relative h-10 w-[127.258px] shrink-0 overflow-clip ${className}`}
    >
      {layers.map(({ src, inset }) => (
        <div key={src} className={`absolute ${inset}`}>
          <img src={src} alt="" className="absolute inset-0 block size-full max-w-none" />
        </div>
      ))}
    </div>
  )
}
