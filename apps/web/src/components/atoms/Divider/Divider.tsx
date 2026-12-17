export interface DividerProps {
  label?: string
  className?: string
}

export function Divider({ label, className = '' }: DividerProps) {
  if (!label) {
    return <hr className={`border-t border-muted ${className}`} />
  }
  return (
    <div role="separator" aria-label={label} className={`flex items-center gap-4 ${className}`}>
      <span className="h-px flex-1 bg-muted" />
      <span className="text-base text-offwhite">{label}</span>
      <span className="h-px flex-1 bg-muted" />
    </div>
  )
}
