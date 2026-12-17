// Espelham os records de apps/api/Contracts/*.cs (JSON em camelCase).

export interface LoginRequest {
  email: string
  password: string
}

export interface TokenResponse {
  accessToken: string
  tokenType: string
  expiresIn: number
}

export interface RegisterUserRequest {
  name: string
  email: string
  password: string
}

export interface UserResponse {
  id: string
  name: string
  email: string
  createdAt: string
}

export interface PagedResponse<T> {
  items: T[]
  page: number
  pageSize: number
  totalCount: number
}

export interface AuthorResponse {
  id: string
  name: string
  /** Apelido de exibição, sem o `@`. */
  handle: string
}

export interface PostSummaryResponse {
  id: string
  title: string
  description: string
  /** `null` quando o post não tem imagem (o front mostra o placeholder). */
  thumbnailUrl: string | null
  tags: string[]
  author: AuthorResponse
  likesCount: number
  commentsCount: number
  likedByMe: boolean
  createdAt: string
}

export interface PostDetailsResponse extends PostSummaryResponse {
  code: string | null
}

/** `-createdAt` = Recentes, `-likes` = Populares. */
export type PostSort = '-createdAt' | '-likes'

export interface PostListParams {
  q?: string
  tags?: string[]
  sort?: PostSort
  page?: number
  pageSize?: number
}

export interface CreatePostRequest {
  title: string
  description: string
  code?: string
  tags: string[]
  thumbnail?: File | null
}

export interface CommentResponse {
  id: string
  parentId: string | null
  body: string
  author: AuthorResponse
  createdAt: string
  replies: CommentResponse[]
}

export interface CreateCommentRequest {
  body: string
  parentId?: string
}

export interface TagResponse {
  name: string
  postCount: number
}
