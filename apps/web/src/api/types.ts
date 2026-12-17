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
  /** Apelido público e único, sem o `@`. */
  handle: string
  bio: string | null
  /** `null` quando o usuário não tem foto (o front mostra as iniciais). */
  avatarUrl: string | null
  createdAt: string
}

/** Perfil público (`GET /profiles/{handle}`), sem o email. */
export interface ProfileResponse {
  id: string
  name: string
  handle: string
  bio: string | null
  avatarUrl: string | null
  postsCount: number
  /** Pessoas distintas que curtiram ou comentaram os posts do usuário. */
  connectionsCount: number
  createdAt: string
}

export interface UpdateProfileRequest {
  name: string
  /** Com ou sem `@`; a API salva em minúsculas. */
  handle: string
  bio?: string | null
}

export interface AvatarResponse {
  avatarUrl: string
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
  /** Apelido público, sem o `@`. */
  handle: string
  avatarUrl: string | null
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
  sharesCount: number
  likedByMe: boolean
  sharedByMe: boolean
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
  /** Abas do perfil: posts do autor, curtidos ou compartilhados pelo usuário (ids). */
  authorId?: string
  likedBy?: string
  sharedBy?: string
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
