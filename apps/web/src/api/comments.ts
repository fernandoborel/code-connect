import { api } from './client'
import type { CommentResponse, CreateCommentRequest, PagedResponse } from './types'

/** `GET /posts/{id}/comments` — comentários raiz paginados, cada um com as respostas. */
export async function listComments(
  postId: string,
  params: { page?: number; pageSize?: number } = {},
): Promise<PagedResponse<CommentResponse>> {
  const { data } = await api.get<PagedResponse<CommentResponse>>(
    `/posts/${encodeURIComponent(postId)}/comments`,
    { params },
  )
  return data
}

/** `POST /posts/{id}/comments` — comenta ou responde (`parentId`); requer token. */
export async function createComment(postId: string, request: CreateCommentRequest): Promise<CommentResponse> {
  const { data } = await api.post<CommentResponse>(`/posts/${encodeURIComponent(postId)}/comments`, request)
  return data
}
