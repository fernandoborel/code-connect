import { afterEach, describe, expect, it } from 'vitest'
import { login } from './auth'
import { api } from './client'
import { createComment, listComments } from './comments'
import { createPost, getPost, likePost, listPosts, sharePost, unlikePost } from './posts'
import { getProfile } from './profiles'
import { listTags } from './tags'
import { mockApi } from './testAdapter'
import { getCurrentUser, registerUser, removeAvatar, updateProfile, uploadAvatar } from './users'

describe('api endpoints', () => {
  let restore = () => {}
  afterEach(() => restore())

  it('login posts the credentials to /auth/tokens and returns the token', async () => {
    const token = { accessToken: 'jwt', tokenType: 'Bearer', expiresIn: 3600 }
    const mock = mockApi(() => ({ status: 200, data: token }))
    restore = mock.restore
    await expect(login({ email: 'ana@email.com', password: 'segredo123' })).resolves.toEqual(token)
    expect(mock.requests[0]).toMatchObject({ method: 'post', url: '/auth/tokens' })
    expect(JSON.parse(mock.requests[0].data)).toEqual({ email: 'ana@email.com', password: 'segredo123' })
  })

  it('registerUser posts to /users', async () => {
    const mock = mockApi(() => ({ status: 201 }))
    restore = mock.restore
    await registerUser({ name: 'Ana', email: 'ana@email.com', password: 'segredo123' })
    expect(mock.requests[0]).toMatchObject({ method: 'post', url: '/users' })
    expect(JSON.parse(mock.requests[0].data)).toEqual({
      name: 'Ana',
      email: 'ana@email.com',
      password: 'segredo123',
    })
  })

  it('registerUser rejects on 409', async () => {
    restore = mockApi(() => ({ status: 409, data: { title: 'Conflito' } })).restore
    await expect(
      registerUser({ name: 'Ana', email: 'ana@email.com', password: 'segredo123' }),
    ).rejects.toMatchObject({ response: { status: 409 } })
  })

  it('getCurrentUser reads /users/me', async () => {
    const user = { id: '1', name: 'Ana', email: 'ana@email.com', createdAt: '2026-01-01T00:00:00Z' }
    const mock = mockApi(() => ({ status: 200, data: user }))
    restore = mock.restore
    await expect(getCurrentUser()).resolves.toEqual(user)
    expect(mock.requests[0]).toMatchObject({ method: 'get', url: '/users/me' })
  })

  it('listPosts sends search, repeated tags, sort and paging as query string', async () => {
    const page = { items: [], page: 2, pageSize: 6, totalCount: 0 }
    const mock = mockApi(() => ({ status: 200, data: page }))
    restore = mock.restore
    await expect(
      listPosts({ q: '  react  ', tags: ['react', 'css'], sort: '-likes', page: 2, pageSize: 6 }),
    ).resolves.toEqual(page)
    expect(mock.requests[0]).toMatchObject({ method: 'get', url: '/posts' })
    expect(api.getUri(mock.requests[0])).toBe(
      '/api/v1/posts?q=react&tags=react&tags=css&sort=-likes&page=2&pageSize=6',
    )
  })

  it('listPosts omits empty search and tags', async () => {
    const mock = mockApi(() => ({ status: 200, data: { items: [], page: 1, pageSize: 12, totalCount: 0 } }))
    restore = mock.restore
    await listPosts({ q: '   ', tags: [] })
    expect(api.getUri(mock.requests[0])).toBe('/api/v1/posts')
  })

  it('getPost reads /posts/{id}', async () => {
    const mock = mockApi(() => ({ status: 200, data: { id: 'p1' } }))
    restore = mock.restore
    await expect(getPost('p1')).resolves.toEqual({ id: 'p1' })
    expect(mock.requests[0]).toMatchObject({ method: 'get', url: '/posts/p1' })
  })

  it('createPost sends multipart form data with repeated tags and the image', async () => {
    const mock = mockApi(() => ({ status: 201, data: { id: 'p1' } }))
    restore = mock.restore
    const thumbnail = new File(['img'], 'capa.png', { type: 'image/png' })
    await createPost({
      title: 'Projeto',
      description: 'Descrição',
      code: 'const a = 1',
      tags: ['React', 'CSS'],
      thumbnail,
    })
    const request = mock.requests[0]
    expect(request).toMatchObject({ method: 'post', url: '/posts' })
    expect(request.data).toBeInstanceOf(FormData)
    const form = request.data as FormData
    expect(form.get('title')).toBe('Projeto')
    expect(form.get('description')).toBe('Descrição')
    expect(form.get('code')).toBe('const a = 1')
    expect(form.getAll('tags')).toEqual(['React', 'CSS'])
    expect(form.get('thumbnail')).toBeInstanceOf(File)
  })

  it('createPost omits optional fields', async () => {
    const mock = mockApi(() => ({ status: 201, data: { id: 'p1' } }))
    restore = mock.restore
    await createPost({ title: 'Projeto', description: 'Descrição', tags: ['React'] })
    const form = mock.requests[0].data as FormData
    expect(form.has('code')).toBe(false)
    expect(form.has('thumbnail')).toBe(false)
  })

  it('likePost and unlikePost use PUT/DELETE on /likes/me', async () => {
    const mock = mockApi(() => ({ status: 204 }))
    restore = mock.restore
    await likePost('p1')
    await unlikePost('p1')
    expect(mock.requests.map((r) => [r.method, r.url])).toEqual([
      ['put', '/posts/p1/likes/me'],
      ['delete', '/posts/p1/likes/me'],
    ])
  })

  it('listComments and createComment use /posts/{id}/comments', async () => {
    const mock = mockApi((config) =>
      config.method === 'get'
        ? { status: 200, data: { items: [], page: 1, pageSize: 20, totalCount: 0 } }
        : { status: 201, data: { id: 'c1' } },
    )
    restore = mock.restore
    await listComments('p1', { page: 2 })
    await createComment('p1', { body: 'Oi', parentId: 'c0' })
    expect(api.getUri(mock.requests[0])).toBe('/api/v1/posts/p1/comments?page=2')
    expect(mock.requests[1]).toMatchObject({ method: 'post', url: '/posts/p1/comments' })
    expect(JSON.parse(mock.requests[1].data)).toEqual({ body: 'Oi', parentId: 'c0' })
  })

  it('listTags reads /tags', async () => {
    const mock = mockApi(() => ({ status: 200, data: { items: [], page: 1, pageSize: 8, totalCount: 0 } }))
    restore = mock.restore
    await listTags({ pageSize: 8 })
    expect(api.getUri(mock.requests[0])).toBe('/api/v1/tags?pageSize=8')
  })

  it('listPosts sends the profile tab filters', async () => {
    const mock = mockApi(() => ({ status: 200, data: { items: [], page: 1, pageSize: 12, totalCount: 0 } }))
    restore = mock.restore
    await listPosts({ authorId: 'u1' })
    await listPosts({ likedBy: 'u1' })
    await listPosts({ sharedBy: 'u1' })
    expect(mock.requests.map((r) => api.getUri(r))).toEqual([
      '/api/v1/posts?authorId=u1',
      '/api/v1/posts?likedBy=u1',
      '/api/v1/posts?sharedBy=u1',
    ])
  })

  it('sharePost uses PUT on /shares/me', async () => {
    const mock = mockApi(() => ({ status: 204 }))
    restore = mock.restore
    await sharePost('p1')
    expect(mock.requests[0]).toMatchObject({ method: 'put', url: '/posts/p1/shares/me' })
  })

  it('getProfile reads /profiles/{handle}', async () => {
    const mock = mockApi(() => ({ status: 200, data: { handle: 'julio' } }))
    restore = mock.restore
    await expect(getProfile('julio')).resolves.toEqual({ handle: 'julio' })
    expect(mock.requests[0]).toMatchObject({ method: 'get', url: '/profiles/julio' })
  })

  it('updateProfile puts the profile to /users/me/profile', async () => {
    const mock = mockApi(() => ({ status: 200, data: { handle: 'julio' } }))
    restore = mock.restore
    await updateProfile({ name: 'Julio', handle: 'julio', bio: 'Oi' })
    expect(mock.requests[0]).toMatchObject({ method: 'put', url: '/users/me/profile' })
    expect(JSON.parse(mock.requests[0].data)).toEqual({ name: 'Julio', handle: 'julio', bio: 'Oi' })
  })

  it('uploadAvatar sends multipart and removeAvatar deletes', async () => {
    const mock = mockApi((config) =>
      config.method === 'put' ? { status: 200, data: { avatarUrl: '/media/uploads/a.png' } } : { status: 204 },
    )
    restore = mock.restore
    const file = new File(['img'], 'foto.png', { type: 'image/png' })
    await expect(uploadAvatar(file)).resolves.toEqual({ avatarUrl: '/media/uploads/a.png' })
    await removeAvatar()
    expect(mock.requests[0]).toMatchObject({ method: 'put', url: '/users/me/avatar' })
    expect((mock.requests[0].data as FormData).get('avatar')).toBe(file)
    expect(mock.requests[1]).toMatchObject({ method: 'delete', url: '/users/me/avatar' })
  })
})
