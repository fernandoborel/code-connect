import { useEffect, useId, useRef, useState } from 'react'
import type { ChangeEvent, ReactNode } from 'react'
import { Button } from '../../atoms/Button'
import { Icon } from '../../atoms/Icon'
import { IMAGE_TYPES, MAX_IMAGE_BYTES } from './imageRules'
const INVALID_IMAGE_MESSAGE = 'Escolha uma imagem PNG, JPEG ou WebP de até 2 MB.'

export interface ImagePickerProps {
  /** Arquivo escolhido (o componente pai guarda o valor para enviar no formulário). */
  value: File | null
  onChange: (file: File | null) => void
  /** Pré-visualização: recebe a URL local do arquivo escolhido (ou `null`). */
  renderPreview: (previewUrl: string | null) => ReactNode
  /** Erro vindo de fora (ex.: servidor); o erro de arquivo inválido é tratado aqui. */
  error?: string
  /** Avisa o pai que o arquivo escolhido foi recusado (tipo ou tamanho). */
  onInvalid?: (message: string) => void
  chooseLabel?: string
  changeLabel?: string
  /** Nome acessível do botão de remover; recebe o nome do arquivo. */
  removeLabel?: (fileName: string) => string
  className?: string
}

/**
 * Escolha de imagem com pré-visualização: input de arquivo oculto, botão "Carregar imagem",
 * nome do arquivo com botão de remover e validação de tipo (png/jpeg/webp) e tamanho (até 2 MB).
 * Usado na publicação de posts e na foto do perfil.
 */
export function ImagePicker({
  value,
  onChange,
  renderPreview,
  error,
  onInvalid,
  chooseLabel = 'Carregar imagem',
  changeLabel = 'Trocar imagem',
  removeLabel = (name) => `Remover imagem ${name}`,
  className = '',
}: ImagePickerProps) {
  const errorId = useId()
  const fileInput = useRef<HTMLInputElement>(null)
  const previewRef = useRef<string | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [invalid, setInvalid] = useState<string | undefined>()

  // Libera a URL da pré-visualização ao sair da tela.
  useEffect(
    () => () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current)
    },
    [],
  )

  function select(file: File | null) {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current)
    previewRef.current = file ? URL.createObjectURL(file) : null
    setPreview(previewRef.current)
    onChange(file)
  }

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null
    event.target.value = ''
    if (!file) return
    if (!IMAGE_TYPES.includes(file.type) || file.size > MAX_IMAGE_BYTES) {
      setInvalid(INVALID_IMAGE_MESSAGE)
      onInvalid?.(INVALID_IMAGE_MESSAGE)
      return
    }
    setInvalid(undefined)
    select(file)
  }

  const message = invalid ?? error

  return (
    <div className={`flex flex-col gap-4 ${className}`}>
      {renderPreview(value ? preview : null)}
      <div className="flex flex-col gap-2">
        <input
          ref={fileInput}
          type="file"
          accept={IMAGE_TYPES.join(',')}
          onChange={handleFile}
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only"
        />
        <Button
          variant="ghost"
          onClick={() => fileInput.current?.click()}
          icon={<Icon name="upload" size={20} />}
          aria-describedby={message ? errorId : undefined}
        >
          {value ? changeLabel : chooseLabel}
        </Button>
        {value && (
          <p className="flex items-center gap-2 text-base/normal text-input">
            <span className="min-w-0 truncate">{value.name}</span>
            <button
              type="button"
              onClick={() => select(null)}
              aria-label={removeLabel(value.name)}
              className="flex cursor-pointer rounded p-1 transition hover:text-offwhite focus-visible:outline-2 focus-visible:outline-primary"
            >
              <Icon name="close" size={16} />
            </button>
          </p>
        )}
        {message && (
          <p id={errorId} role="alert" className="text-sm text-danger">
            {message}
          </p>
        )}
      </div>
    </div>
  )
}
