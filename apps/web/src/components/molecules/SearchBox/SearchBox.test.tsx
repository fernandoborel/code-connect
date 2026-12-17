import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { SearchBox } from './SearchBox'

function Controlled({ onSubmit }: { onSubmit?: (value: string) => void }) {
  const [value, setValue] = useState('')
  return <SearchBox value={value} onChange={setValue} onSubmit={onSubmit} />
}

describe('SearchBox', () => {
  it('renders a labelled search field inside a search landmark', () => {
    render(<SearchBox value="" onChange={() => {}} />)
    expect(screen.getByRole('search')).toBeInTheDocument()
    const input = screen.getByRole('searchbox', { name: 'Buscar posts' })
    expect(input).toHaveAttribute('placeholder', 'Digite o que você procura')
  })

  it('reports each change', async () => {
    const onChange = vi.fn()
    render(<SearchBox value="" onChange={onChange} />)
    await userEvent.type(screen.getByRole('searchbox'), 'r')
    expect(onChange).toHaveBeenCalledWith('r')
  })

  it('submits the current value on Enter', async () => {
    const onSubmit = vi.fn()
    render(<Controlled onSubmit={onSubmit} />)
    await userEvent.type(screen.getByRole('searchbox'), 'react{Enter}')
    expect(onSubmit).toHaveBeenCalledWith('react')
  })

  it('accepts a custom label and placeholder', () => {
    render(<SearchBox value="" onChange={() => {}} label="Pesquisar" placeholder="Buscar..." />)
    expect(screen.getByRole('searchbox', { name: 'Pesquisar' })).toHaveAttribute('placeholder', 'Buscar...')
  })
})
