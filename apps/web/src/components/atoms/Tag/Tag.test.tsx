import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Tag } from './Tag'

describe('Tag', () => {
  it('renders a static tag with the md size by default', () => {
    render(<Tag label="React" />)
    const tag = screen.getByText('React')
    expect(tag.tagName).toBe('SPAN')
    expect(tag).toHaveClass('bg-muted', 'text-lg/normal')
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('renders the sm size', () => {
    render(<Tag label="React" size="sm" />)
    expect(screen.getByText('React')).toHaveClass('text-base/normal')
  })

  it('is a button when clickable', async () => {
    const onClick = vi.fn()
    render(<Tag label="CSS" onClick={onClick} />)
    await userEvent.click(screen.getByRole('button', { name: 'CSS' }))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('shows a remove button and the active style when removable', async () => {
    const onRemove = vi.fn()
    render(<Tag label="Front-end" onRemove={onRemove} />)
    expect(screen.getByText('Front-end')).toHaveClass('bg-input')
    await userEvent.click(screen.getByRole('button', { name: 'Remover Front-end' }))
    expect(onRemove).toHaveBeenCalledOnce()
  })

  it('accepts a custom remove label', () => {
    render(<Tag label="React" onRemove={() => {}} removeLabel="Remover filtro React" />)
    expect(screen.getByRole('button', { name: 'Remover filtro React' })).toBeInTheDocument()
  })
})
