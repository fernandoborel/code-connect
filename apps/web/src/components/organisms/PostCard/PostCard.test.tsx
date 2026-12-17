import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { PostCard } from './PostCard'
import type { PostCardPost, PostCardProps } from './PostCard'

const post: PostCardPost = {
  id: 'p1',
  title: 'Dashboard com glassmorphism',
  description: 'Tela de login translúcida.',
  thumbnailUrl: '/media/seed/post-1.png',
  tags: ['React', 'CSS'],
  author: { name: 'Julio', handle: 'julio' },
  likesCount: 12,
  commentsCount: 3,
  likedByMe: false,
}

function LocationProbe() {
  const location = useLocation()
  return <p>em {location.pathname}{location.hash} {JSON.stringify(location.state)}</p>
}

function renderCard(props: Partial<PostCardProps> = {}) {
  return render(
    <MemoryRouter initialEntries={['/?q=react']}>
      <Routes>
        <Route path="/" element={<PostCard post={post} authenticated={false} {...props} />} />
        <Route path="*" element={<LocationProbe />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('PostCard', () => {
  it('renders the feed card with image, title link, description, tags and author', () => {
    renderCard()
    expect(screen.getByRole('img', { name: 'Imagem do projeto Dashboard com glassmorphism' })).toBeInTheDocument()
    const title = screen.getByRole('heading', { level: 2, name: 'Dashboard com glassmorphism' })
    expect(title).toHaveClass('text-lg/normal')
    expect(screen.getByRole('link', { name: 'Dashboard com glassmorphism' })).toHaveAttribute('href', '/posts/p1')
    expect(screen.getByText('Tela de login translúcida.')).toHaveClass('line-clamp-3')
    expect(screen.getByRole('list', { name: 'Tags' })).toHaveTextContent('ReactCSS')
    expect(screen.getByText('@julio', { exact: false })).toBeInTheDocument()
  })

  it('shows the placeholder when the post has no image', () => {
    renderCard({ post: { ...post, thumbnailUrl: null } })
    expect(screen.getByTestId('thumbnail-placeholder')).toBeInTheDocument()
  })

  it('hides the tag list when there are no tags', () => {
    renderCard({ post: { ...post, tags: [] } })
    expect(screen.queryByRole('list', { name: 'Tags' })).not.toBeInTheDocument()
  })

  it('sends anonymous users to login when they try to like, remembering the page', async () => {
    renderCard()
    expect(screen.queryByRole('button', { name: /^Curtir/ })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('link', { name: 'Entre para curtir: 12' }))
    expect(screen.getByText('em /login {"from":"/?q=react"}')).toBeInTheDocument()
  })

  it('lets authenticated users toggle the like', async () => {
    const onToggleLike = vi.fn()
    renderCard({ authenticated: true, onToggleLike, post: { ...post, likedByMe: true } })
    const like = screen.getByRole('button', { name: 'Curtir: 12' })
    expect(like).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(like)
    expect(onToggleLike).toHaveBeenCalledOnce()
  })

  it('shares the post', async () => {
    const onShare = vi.fn()
    renderCard({ onShare })
    await userEvent.click(screen.getByRole('button', { name: 'Compartilhar' }))
    expect(onShare).toHaveBeenCalledOnce()
  })

  it('shows the shares count and the author photo when given', () => {
    renderCard({ post: { ...post, sharesCount: 7, author: { ...post.author, avatarUrl: '/julio.png' } } })
    expect(screen.getByRole('button', { name: 'Compartilhar: 7' })).toBeInTheDocument()
    expect(document.querySelector('img[src="/julio.png"]')).toBeInTheDocument()
  })

  it('links the comments counter to the comments of the post', async () => {
    renderCard()
    await userEvent.click(screen.getByRole('link', { name: 'Comentários: 3' }))
    expect(screen.getByText('em /posts/p1#comentarios null')).toBeInTheDocument()
  })

  it('renders the details variant with an h1, full description and a comments button', async () => {
    const onCommentsClick = vi.fn()
    renderCard({ variant: 'details', onCommentsClick })
    expect(screen.getByRole('heading', { level: 1, name: 'Dashboard com glassmorphism' })).toHaveClass('text-xl/normal')
    expect(screen.queryByRole('link', { name: 'Dashboard com glassmorphism' })).not.toBeInTheDocument()
    expect(screen.getByText('Tela de login translúcida.')).not.toHaveClass('line-clamp-3')
    await userEvent.click(screen.getByRole('button', { name: 'Comentários: 3' }))
    expect(onCommentsClick).toHaveBeenCalledOnce()
  })
})
