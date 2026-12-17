import { useId } from 'react'
import { Label } from '../../atoms/Label'
import { Textarea } from '../../atoms/Textarea'
import type { TextareaProps } from '../../atoms/Textarea'

export interface TextareaFieldProps extends Omit<TextareaProps, 'invalid'> {
  label: string
  error?: string
}

/** Label + Textarea + mensagem de erro (mesmo padrão do FormField). */
export function TextareaField({ label, error, id, className = '', ...props }: TextareaFieldProps) {
  const generatedId = useId()
  const fieldId = id ?? generatedId
  const errorId = `${fieldId}-error`

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <Label htmlFor={fieldId}>{label}</Label>
      <Textarea
        id={fieldId}
        invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        {...props}
      />
      {error && (
        <p id={errorId} role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
