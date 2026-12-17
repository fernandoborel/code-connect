import { api } from './client'
import type {
  CreatePostRequest,
  PagedResponse,
  PostDetailsResponse,
  PostListParams,
  PostSummaryResponse,
} from './types'

/** `GET /posts` — feed público, com busca full-text (`q`), tags, ordenação e paginação. */
export async function listPosts(params: PostListParams = {}): Promise<PagedResponse<PostSummaryResponse>> {
  const { data } = await api.get<PagedResponse<PostSummaryResponse>>('/posts', {
    params: {
      q: params.q?.trim() || undefined,
      tags: params.tags?.length ? params.tags : undefined,
      sort: params.sort,
      authorId: params.authorId,
      likedBy: params.likedBy,
      sharedBy: params.sharedBy,
      page: params.page,
      pageSize: params.pageSize,
    },
    // `tags=react&tags=css` (sem colchetes), como a API espera.
    paramsSerializer: { indexes: null },
  })
  return data
}

/** `GET /posts/{id}` — post completo, com o código. */
export async function getPost(postId: string): Promise<PostDetailsResponse> {
  const { data } = await api.get<PostDetailsResponse>(`/posts/${encodeURIComponent(postId)}`)
  return data
}

/** `POST /posts` (multipart) — publica um post; requer token. */
export async function createPost(request: CreatePostRequest): Promise<PostDetailsResponse> {
  const form = new FormData()
  form.append('title', request.title)
  form.append('description', request.description)
  if (request.code) form.append('code', request.code)
  for (const tag of request.tags) form.append('tags', tag)
  if (request.thumbnail) form.append('thumbnail', request.thumbnail)

  const { data } = await api.post<PostDetailsResponse>('/posts', form, {
    // O padrão da instância é JSON; com multipart o navegador completa o boundary.
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

/** `PUT /posts/{id}/likes/me` — curte (idempotente); requer token. */
export async function likePost(postId: string): Promise<void> {
  await api.put(`/posts/${encodeURIComponent(postId)}/likes/me`)
}

/** `DELETE /posts/{id}/likes/me` — remove a curtida (idempotente); requer token. */
export async function unlikePost(postId: string): Promise<void> {
  await api.delete(`/posts/${encodeURIComponent(postId)}/likes/me`)
}

/** `PUT /posts/{id}/shares/me` — registra o compartilhamento (idempotente); requer token. */
export async function sharePost(postId: string): Promise<void> {
  await api.put(`/posts/${encodeURIComponent(postId)}/shares/me`)
}
