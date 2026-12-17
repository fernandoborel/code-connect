import { api } from './client'
import type { PagedResponse, TagResponse } from './types'

/** `GET /tags` — tags mais usadas (sugestões de filtro do feed). */
export async function listTags(
  params: { sort?: '-postCount' | 'name'; page?: number; pageSize?: number } = {},
): Promise<PagedResponse<TagResponse>> {
  const { data } = await api.get<PagedResponse<TagResponse>>('/tags', { params })
  return data
}
