import type { CommentResponse, PostDetailsResponse, PostSummaryResponse, ProfileResponse, UserResponse } from '../../api'

/** Dados de exemplo para os testes dos pages. */
export function makePost(overrides: Partial<PostDetailsResponse> = {}): PostDetailsResponse {
  return {
    id: 'p1',
    title: 'Dashboard com glassmorphism',
    description: 'Tela de login translúcida.',
    code: 'const a = 1',
    thumbnailUrl: '/media/seed/post-1.png',
    tags: ['React', 'CSS'],
    author: { id: 'u1', name: 'Julio', handle: 'julio', avatarUrl: null },
    likesCount: 2,
    commentsCount: 1,
    sharesCount: 0,
    likedByMe: false,
    sharedByMe: false,
    createdAt: '2026-12-16T10:00:00Z',
    ...overrides,
  }
}

export function makeSummary(overrides: Partial<PostSummaryResponse> = {}): PostSummaryResponse {
  const { code: _, ...summary } = makePost(overrides)
  return summary
}

export function makeComment(overrides: Partial<CommentResponse> = {}): CommentResponse {
  return {
    id: 'c1',
    parentId: null,
    body: 'Achei muito bom!',
    author: { id: 'u2', name: 'Marcia', handle: 'marcia', avatarUrl: null },
    createdAt: '2026-12-16T11:00:00Z',
    replies: [],
    ...overrides,
  }
}

export function page<T>(items: T[], totalCount = items.length, pageNumber = 1, pageSize = 12) {
  return { items, page: pageNumber, pageSize, totalCount }
}

export function makeUser(overrides: Partial<UserResponse> = {}): UserResponse {
  return {
    id: 'u1',
    name: 'Julio',
    email: 'julio@codeconnect.dev',
    handle: 'julio',
    bio: null,
    avatarUrl: null,
    createdAt: '2026-11-16T10:00:00Z',
    ...overrides,
  }
}

export function makeProfile(overrides: Partial<ProfileResponse> = {}): ProfileResponse {
  return {
    id: 'u1',
    name: 'Julio Oliveira',
    handle: 'julio',
    bio: 'Dev front-end apaixonado por acessibilidade.',
    avatarUrl: '/media/seed/avatar-julio.png',
    postsCount: 3,
    connectionsCount: 25,
    createdAt: '2026-11-16T10:00:00Z',
    ...overrides,
  }
}
