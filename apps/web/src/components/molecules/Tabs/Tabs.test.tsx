import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Tabs } from './Tabs'

const items = [
  { value: 'recent', label: 'Recentes' },
  { value: 'popular', label: 'Populares' },
] as const

function Controlled({ onChange }: { onChange?: (v: string) => void }) {
  const [value, setValue] = useState<'recent' | 'popular'>('recent')
  return (
    <Tabs
      label="Ordenar posts"
      items={[...items]}
      value={value}
      onChange={(v) => {
        setValue(v)
        onChange?.(v)
      }}
    />
  )
}

describe('Tabs', () => {
  it('renders a labelled tablist with the selected tab highlighted', () => {
    render(<Controlled />)
    expect(screen.getByRole('tablist', { name: 'Ordenar posts' })).toBeInTheDocument()
    const recent = screen.getByRole('tab', { name: 'Recentes' })
    expect(recent).toHaveAttribute('aria-selected', 'true')
    expect(recent).toHaveAttribute('tabindex', '0')
    expect(recent).toHaveClass('text-primary')
    expect(screen.getByRole('tab', { name: 'Populares' })).toHaveAttribute('tabindex', '-1')
  })

  it('selects a tab on click', async () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} />)
    await userEvent.click(screen.getByRole('tab', { name: 'Populares' }))
    expect(onChange).toHaveBeenCalledWith('popular')
    expect(screen.getByRole('tab', { name: 'Populares' })).toHaveAttribute('aria-selected', 'true')
  })

  it('moves the selection with the arrow, Home and End keys', async () => {
    render(<Controlled />)
    screen.getByRole('tab', { name: 'Recentes' }).focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: 'Populares' })).toHaveFocus()
    expect(screen.getByRole('tab', { name: 'Populares' })).toHaveAttribute('aria-selected', 'true')
    await userEvent.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: 'Recentes' })).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}')
    expect(screen.getByRole('tab', { name: 'Populares' })).toHaveFocus()
    await userEvent.keyboard('{Home}')
    expect(screen.getByRole('tab', { name: 'Recentes' })).toHaveAttribute('aria-selected', 'true')
    await userEvent.keyboard('{End}')
    expect(screen.getByRole('tab', { name: 'Populares' })).toHaveAttribute('aria-selected', 'true')
    await userEvent.keyboard('a')
    expect(screen.getByRole('tab', { name: 'Populares' })).toHaveFocus()
  })
})
