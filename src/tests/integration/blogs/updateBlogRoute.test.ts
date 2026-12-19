import { beforeEach, describe, expect, it, vi } from 'vitest'

const { requireAuthority, updateBlog } = vi.hoisted(() => ({
  requireAuthority: vi.fn(),
  updateBlog: vi.fn(),
}))

vi.mock('@/features/auth/services/sessionService', () => ({
  requireAuthority,
}))

vi.mock('@/features/shop/services/BlogService', () => ({
  BlogService: {
    updateBlog,
  },
}))

import { POST } from '@/app/api/shop/blogs/update/route'

describe('POST /api/shop/blogs/update', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    requireAuthority.mockResolvedValue(undefined)
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('updates a blog for an authorized admin', async () => {
    const body = {
      id: 7,
      title: 'Updated title',
      slug: 'updated-title',
    }
    const blog = { ...body }
    updateBlog.mockResolvedValue(blog)

    const response = await POST(
      new Request('http://localhost/api/shop/blogs/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
    )

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(blog)
    expect(requireAuthority).toHaveBeenCalledWith({
      requiredRole: 'ADMIN',
    })
    expect(updateBlog).toHaveBeenCalledWith(body)
  })

  it('returns 400 when the blog id is missing', async () => {
    const response = await POST(
      new Request('http://localhost/api/shop/blogs/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Updated title' }),
      }),
    )

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: 'Blog id is required' })
    expect(updateBlog).not.toHaveBeenCalled()
  })

  it('propagates authorization failure without updating a blog', async () => {
    requireAuthority.mockRejectedValue(new Error('Forbidden'))

    await expect(
      POST(
        new Request('http://localhost/api/shop/blogs/update', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: 7, title: 'Restricted' }),
        }),
      ),
    ).rejects.toThrow('Forbidden')

    expect(updateBlog).not.toHaveBeenCalled()
  })

  it('returns 500 when blog update fails', async () => {
    updateBlog.mockRejectedValue(new Error('Update failed'))

    const response = await POST(
      new Request('http://localhost/api/shop/blogs/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: 7, title: 'Updated title' }),
      }),
    )

    expect(response.status).toBe(500)
    expect(await response.json()).toEqual({ error: 'Update failed' })
  })
})
