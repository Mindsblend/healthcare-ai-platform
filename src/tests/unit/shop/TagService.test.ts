import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/prisma', () => ({
  prisma: {
    tag: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
    },
    product: {
      findMany: vi.fn(),
      count: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}))

import { prisma } from '@/lib/prisma'
import { TagService } from '@/features/shop/services/TagService'

describe('TagService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('fetchActiveTags', () => {
    const expectedSelect = {
      id: true,
      name: true,
      slug: true,
      description: true,
      icon: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    }

    it('fetches only active tags with summary fields', async () => {
      const tags = [
        {
          id: 1,
          name: 'بهداشت',
          slug: 'behdasht',
          description: 'توضیحات',
          icon: null,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]

      vi.mocked(prisma.tag.findMany).mockResolvedValue(tags)

      const result = await TagService.fetchActiveTags()

      expect(prisma.tag.findMany).toHaveBeenCalledWith({
        where: { isActive: true },
        select: expectedSelect,
        orderBy: { name: 'asc' },
      })
      expect(result).toEqual(tags)
    })

    it('returns an empty array when there are no active tags', async () => {
      vi.mocked(prisma.tag.findMany).mockResolvedValue([])

      await expect(TagService.fetchActiveTags()).resolves.toEqual([])
    })

    it('propagates database errors', async () => {
      const error = new Error('Database unavailable')
      vi.mocked(prisma.tag.findMany).mockRejectedValue(error)

      await expect(TagService.fetchActiveTags()).rejects.toBe(error)
    })
  })

  describe('fetchTagBySlug', () => {
    const tag = {
      id: 1,
      name: 'بهداشت',
      slug: 'behdasht',
      description: 'توضیحات',
      icon: null,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    const products = [
      {
        id: 1,
        title: 'محصول ۱',
        price: 100000,
        discount: null,
        discountedPrice: null,
        solution: 'توضیحات راه حل',
        slug: 'prod-1',
        image: '/img/1.jpg',
        categoryId: 1,
        category: { name: 'دسته‌بندی', iconPath: '/icon.svg' },
      },
    ]

    const baseWhere = {
      isActive: true,
      productTags: { some: { tagId: 1 } },
    }

    beforeEach(() => {
      vi.mocked(prisma.tag.findUnique).mockResolvedValue(tag)
      vi.mocked(prisma.product.findMany).mockResolvedValue(products)
      vi.mocked(prisma.product.count).mockResolvedValue(1)
      vi.mocked(prisma.$transaction).mockResolvedValue([products, 1])
    })

    it('returns the tag and its paginated products sorted by best-selling', async () => {
      const result = await TagService.fetchTagBySlug({ slug: 'behdasht' })

      expect(prisma.tag.findUnique).toHaveBeenCalledWith({
        where: { slug: 'behdasht', isActive: true },
        select: expect.anything(),
      })

      expect(prisma.product.findMany).toHaveBeenCalledWith({
        where: baseWhere,
        orderBy: [{ createdAt: 'desc' }],
        skip: 0,
        take: 12,
        select: expect.anything(),
      })

      expect(prisma.product.count).toHaveBeenCalledWith({ where: baseWhere })

      expect(result).toEqual({
        tag,
        products,
        pagination: { page: 1, limit: 12, total: 1, totalPages: 1 },
      })
    })

    it('returns null when the tag does not exist or is inactive', async () => {
      vi.mocked(prisma.tag.findUnique).mockResolvedValue(null)

      const result = await TagService.fetchTagBySlug({ slug: 'missing' })

      expect(result).toBeNull()
    })

    it('supports cheapest sort', async () => {
      await TagService.fetchTagBySlug({ slug: 'behdasht', sort: 'cheapest' })

      expect(prisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: [{ price: 'asc' }] }),
      )
    })

    it('supports highest-discount sort', async () => {
      await TagService.fetchTagBySlug({
        slug: 'behdasht',
        sort: 'highest-discount',
      })

      expect(prisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: [{ discount: 'desc' }, { price: 'asc' }] }),
      )
    })

    it('applies custom page and limit', async () => {
      vi.mocked(prisma.product.count).mockResolvedValue(25)

      await TagService.fetchTagBySlug({ slug: 'behdasht', page: 2, limit: 10 })

      expect(prisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 10, take: 10 }),
      )
      expect(prisma.$transaction).toHaveBeenCalledTimes(1)
    })

    it('clamps limit to MAX_LIMIT', async () => {
      await TagService.fetchTagBySlug({ slug: 'behdasht', limit: 999 })

      expect(prisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ take: 100 }),
      )
    })

    it('computes totalPages correctly', async () => {
      vi.mocked(prisma.product.count).mockResolvedValue(25)
      vi.mocked(prisma.$transaction).mockResolvedValue([products, 25])

      const result = await TagService.fetchTagBySlug({
        slug: 'behdasht',
        limit: 10,
      })

      expect(result?.pagination).toEqual({
        page: 1,
        limit: 10,
        total: 25,
        totalPages: 3,
      })
    })

    it('propagates database errors', async () => {
      const error = new Error('Database unavailable')
      vi.mocked(prisma.tag.findUnique).mockRejectedValue(error)

      await expect(
        TagService.fetchTagBySlug({ slug: 'behdasht' }),
      ).rejects.toBe(error)
    })
  })
})
