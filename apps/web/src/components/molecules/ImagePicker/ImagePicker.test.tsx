import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ImagePicker } from './ImagePicker'
import type { ImagePickerProps } from './ImagePicker'

function Harness(props: Partial<ImagePickerProps> & { onFile?: (file: File | null) => void }) {
  const [file, setFile] = useState<File | null>(null)
  return (
    <ImagePicker
      value={file}
      onChange={(next) => {
        setFile(next)
        props.onFile?.(next)
      }}
      renderPreview={(url) => <p data-testid="preview">{url ?? 'sem imagem'}</p>}
      {...props}
    />
  )
}

function fileInput(container: HTMLElement) {
  return container.querySelector<HTMLInputElement>('input[type="file"]')!
}

describe('ImagePicker', () => {
  beforeEach(() => {
    let n = 0
    URL.createObjectURL = vi.fn(() => `blob:preview-${++n}`)
    URL.revokeObjectURL = vi.fn()
  })
  afterEach(() => vi.restoreAllMocks())

  it('renders the empty preview and the choose button with a hidden file input', () => {
    const { container } = render(<Harness />)
    expect(screen.getByTestId('preview')).toHaveTextContent('sem imagem')
    expect(screen.getByRole('button', { name: 'Carregar imagem' })).toBeInTheDocument()
    expect(fileInput(container)).toHaveAttribute('accept', 'image/png,image/jpeg,image/webp')
  })

  it('opens the file dialog from the button', async () => {
    const { container } = render(<Harness />)
    const click = vi.spyOn(fileInput(container), 'click')
    await userEvent.click(screen.getByRole('button', { name: 'Carregar imagem' }))
    expect(click).toHaveBeenCalledOnce()
  })

  it('previews the chosen image and removes it', async () => {
    const onFile = vi.fn()
    const { container } = render(<Harness onFile={onFile} />)
    const file = new File(['img'], 'foto.png', { type: 'image/png' })
    await userEvent.upload(fileInput(container), file)
    expect(onFile).toHaveBeenLastCalledWith(file)
    expect(screen.getByTestId('preview')).toHaveTextContent('blob:preview-1')
    expect(screen.getByRole('button', { name: 'Trocar imagem' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Remover imagem foto.png' }))
    expect(onFile).toHaveBeenLastCalledWith(null)
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview-1')
    expect(screen.getByTestId('preview')).toHaveTextContent('sem imagem')
  })

  it('rejects wrong types and files over 2 MB', async () => {
    const onInvalid = vi.fn()
    const { container } = render(<Harness onInvalid={onInvalid} />)
    await userEvent.upload(fileInput(container), new File(['x'], 'nota.txt', { type: 'text/plain' }), {
      applyAccept: false,
    })
    expect(screen.getByRole('alert')).toHaveTextContent('Escolha uma imagem PNG, JPEG ou WebP de até 2 MB.')
    expect(onInvalid).toHaveBeenCalledOnce()
    const big = new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'grande.png', { type: 'image/png' })
    await userEvent.upload(fileInput(container), big)
    expect(onInvalid).toHaveBeenCalledTimes(2)
    expect(screen.getByTestId('preview')).toHaveTextContent('sem imagem')
  })

  it('uses custom labels and describes the button with an external error', async () => {
    const { container } = render(
      <Harness
        chooseLabel="Escolher foto"
        changeLabel="Trocar foto"
        removeLabel={(name) => `Descartar ${name}`}
        error="Imagem inválida."
      />,
    )
    expect(screen.getByRole('button', { name: 'Escolher foto' })).toHaveAccessibleDescription('Imagem inválida.')
    await userEvent.upload(fileInput(container), new File(['img'], 'eu.webp', { type: 'image/webp' }))
    expect(screen.getByRole('button', { name: 'Trocar foto' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Descartar eu.webp' })).toBeInTheDocument()
  })

  it('revokes the preview URL on unmount', async () => {
    const { container, unmount } = render(<Harness />)
    await userEvent.upload(fileInput(container), new File(['img'], 'a.png', { type: 'image/png' }))
    unmount()
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview-1')
  })
})
