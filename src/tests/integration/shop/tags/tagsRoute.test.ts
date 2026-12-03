import { beforeEach, describe, expect, it, vi } from 'vitest'

const { fetchActiveTags } = vi.hoisted(() => ({
  fetchActiveTags: vi.fn(),
}))

vi.mock('@/features/shop/services/TagService', () => ({
  TagService: {
    fetchActiveTags,
  },
}))

import { GET } from '@/app/api/shop/tags/route'

describe('GET /api/shop/tags', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns active tags with 200', async () => {
    const tags = [
      {
        id: 1,
        name: 'بهداشت',
        slug: 'behdasht',
        description: 'توضیحات بهداشت',
        icon: null,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 2,
        name: 'تغذیه',
        slug: 'taghziyeh',
        description: 'توضیحات تغذیه',
        icon: '/icons/nutrition.svg',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]

    fetchActiveTags.mockResolvedValue(tags)

    const response = await GET(new Request('http://localhost/api/shop/tags'))

    expect(response.status).toBe(200)

    const body = await response.json()
    expect(body).toHaveLength(2)
    expect(body[0]).toMatchObject({
      id: 1,
      name: 'بهداشت',
      slug: 'behdasht',
      description: 'توضیحات بهداشت',
      icon: null,
      isActive: true,
    })
    expect(body[1]).toMatchObject({
      id: 2,
      name: 'تغذیه',
      slug: 'taghziyeh',
      description: 'توضیحات تغذیه',
      icon: '/icons/nutrition.svg',
      isActive: true,
    })

    expect(fetchActiveTags).toHaveBeenCalledTimes(1)
    expect(response.headers.get('Cache-Control')).toContain('s-maxage=300')
  })

  it('returns an empty array when there are no active tags', async () => {
    fetchActiveTags.mockResolvedValue([])

    const response = await GET(new Request('http://localhost/api/shop/tags'))

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual([])
  })

  it('returns 500 when fetching tags fails', async () => {
    fetchActiveTags.mockRejectedValue(new Error('Database unavailable'))

    const response = await GET(new Request('http://localhost/api/shop/tags'))

    expect(response.status).toBe(500)
    expect(await response.json()).toEqual({ error: 'Failed to fetch tags' })
  })
})
