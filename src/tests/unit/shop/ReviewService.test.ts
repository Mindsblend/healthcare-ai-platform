import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'

import { createDomainError, ErrorCode } from '@/lib/errors'

vi.mock('@/lib/prisma', () => {
  const mockPrisma = {
    productReview: {
      create: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
      aggregate: vi.fn(),
      groupBy: vi.fn(),
    },
    product: {
      findUnique: vi.fn(),
    },
    orderItem: {
      findFirst: vi.fn(),
    },
    $transaction: vi.fn(async (arr: any[]) => Promise.all(arr)),
  }

  return { prisma: mockPrisma }
})

import { ReviewService } from '@/features/shop/services/ReviewService'
import { prisma } from '@/lib/prisma'

describe('ReviewService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.resetAllMocks()
  })

  describe('getProductReviewSummary', () => {
    it('returns average rating, count, and distribution for approved reviews', async () => {
      ;(prisma.productReview.aggregate as any).mockResolvedValue({
        _avg: { rating: 4.5 },
        _count: { rating: 4 },
      })
      ;(prisma.productReview.groupBy as any).mockResolvedValue([
        { rating: 5, _count: { rating: 2 } },
        { rating: 4, _count: { rating: 2 } },
      ])

      const result = await ReviewService.getProductReviewSummary(1)

      expect(result.averageRating).toBe(4.5)
      expect(result.reviewCount).toBe(4)
      expect(result.ratingDistribution).toHaveLength(2)
      expect(result.ratingDistribution[0]).toMatchObject({
        rating: 5,
        count: 2,
        percentage: 50,
      })
    })

    it('returns zero summary when no approved reviews exist', async () => {
      ;(prisma.productReview.aggregate as any).mockResolvedValue({
        _avg: { rating: null },
        _count: { rating: 0 },
      })
      ;(prisma.productReview.groupBy as any).mockResolvedValue([])

      const result = await ReviewService.getProductReviewSummary(1)

      expect(result.averageRating).toBe(0)
      expect(result.reviewCount).toBe(0)
      expect(result.ratingDistribution).toEqual([])
    })
  })

  describe('createReview', () => {
    const validInput = {
      productId: 1,
      authorName: 'سارا محمدی',
      rating: 5,
      title: 'Great product',
      comment: 'This product is excellent and I recommend it.',
    }

    const mockUser = {
      id: 'user-1',
      email: 'user@example.com',
      phone: null,
      firstName: 'John',
      lastName: 'Doe',
      role: 'USER' as const,
    }

    it('creates a pending review for an authenticated user', async () => {
      ;(prisma.product.findUnique as any).mockResolvedValue({
        id: 1,
        isActive: true,
      })
      ;(prisma.productReview.findUnique as any).mockResolvedValue(null)
      ;(prisma.orderItem.findFirst as any).mockResolvedValue(null)

      const createdReview = {
        id: 'review-1',
        productId: 1,
        userId: 'user-1',
        rating: 5,
        title: 'Great product',
        comment: 'This product is excellent and I recommend it.',
        status: 'PENDING',
        isVerifiedPurchase: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        user: mockUser,
      }

      ;(prisma.productReview.create as any).mockResolvedValue(createdReview)

      const result = await ReviewService.createReview('user-1', validInput)

      expect(result.status).toBe('PENDING')
      expect(result.rating).toBe(5)
      expect(result.isVerifiedPurchase).toBe(false)
      // Falls back to the reviewer's account name when the stored row has none.
      expect(result.authorName).toBe('John Doe')
      expect(prisma.productReview.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            productId: 1,
            userId: 'user-1',
            authorName: 'سارا محمدی',
            rating: 5,
            status: 'PENDING',
            isVerifiedPurchase: false,
          }),
        }),
      )
    })

    it('sanitizes the reviewer display name and strips HTML', async () => {
      ;(prisma.product.findUnique as any).mockResolvedValue({
        id: 1,
        isActive: true,
      })
      ;(prisma.productReview.findUnique as any).mockResolvedValue(null)
      ;(prisma.orderItem.findFirst as any).mockResolvedValue(null)
      ;(prisma.productReview.create as any).mockResolvedValue({
        id: 'review-1',
        productId: 1,
        userId: 'user-1',
        authorName: 'سارا محمدی',
        rating: 5,
        title: null,
        comment: 'عالی بود',
        status: 'PENDING',
        isVerifiedPurchase: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        user: mockUser,
      })

      const result = await ReviewService.createReview('user-1', {
        ...validInput,
        authorName: '  <script>alert(1)</script>سارا محمدی  ',
      })

      expect(prisma.productReview.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            authorName: 'alert(1) سارا محمدی',
          }),
        }),
      )
      expect(result.authorName).toBe('سارا محمدی')
    })

    it('rejects an author name that is too short', async () => {
      await expect(
        ReviewService.createReview('user-1', {
          ...validInput,
          authorName: 'ا',
        }),
      ).rejects.toThrow(ErrorCode.INVALID_INPUT.message)
    })

    it('calculates verified purchase from delivered orders', async () => {
      ;(prisma.product.findUnique as any).mockResolvedValue({
        id: 1,
        isActive: true,
      })
      ;(prisma.productReview.findUnique as any).mockResolvedValue(null)
      ;(prisma.orderItem.findFirst as any).mockResolvedValue({ id: 'oi-1' })

      const createdReview = {
        id: 'review-1',
        productId: 1,
        userId: 'user-1',
        rating: 5,
        title: null,
        comment: 'Great product',
        status: 'PENDING',
        isVerifiedPurchase: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        user: mockUser,
      }

      ;(prisma.productReview.create as any).mockResolvedValue(createdReview)

      const result = await ReviewService.createReview('user-1', {
        ...validInput,
        title: null,
      })

      expect(result.isVerifiedPurchase).toBe(true)
    })

    it('rejects invalid rating', async () => {
      await expect(
        ReviewService.createReview('user-1', {
          ...validInput,
          rating: 6,
        }),
      ).rejects.toThrow(ErrorCode.INVALID_INPUT.message)

      await expect(
        ReviewService.createReview('user-1', {
          ...validInput,
          rating: 0,
        }),
      ).rejects.toThrow(ErrorCode.INVALID_INPUT.message)
    })

    it('rejects duplicate reviews', async () => {
      ;(prisma.product.findUnique as any).mockResolvedValue({
        id: 1,
        isActive: true,
      })
      ;(prisma.productReview.findUnique as any).mockResolvedValue({
        id: 'existing-review',
        status: 'APPROVED',
      })

      await expect(
        ReviewService.createReview('user-1', validInput),
      ).rejects.toThrow()
    })

    it('rejects inactive product', async () => {
      ;(prisma.product.findUnique as any).mockResolvedValue({
        id: 1,
        isActive: false,
      })

      await expect(
        ReviewService.createReview('user-1', validInput),
      ).rejects.toThrow(ErrorCode.INVALID_INPUT.message)
    })

    it('rejects short comments', async () => {
      ;(prisma.product.findUnique as any).mockResolvedValue({
        id: 1,
        isActive: true,
      })

      await expect(
        ReviewService.createReview('user-1', {
          ...validInput,
          comment: 'Bad',
        }),
      ).rejects.toThrow(ErrorCode.INVALID_INPUT.message)
    })
  })

  describe('updateReview', () => {
    const mockReview = {
      id: 'review-1',
      userId: 'user-1',
      status: 'APPROVED',
      productId: 1,
    }

    it('allows the owner to update their own review', async () => {
      ;(prisma.productReview.findUnique as any).mockResolvedValue(mockReview)

      const updatedReview = {
        ...mockReview,
        rating: 4,
        status: 'PENDING',
        user: {
          id: 'user-1',
          firstName: 'John',
          lastName: 'Doe',
        },
      }

      ;(prisma.productReview.update as any).mockResolvedValue(updatedReview)

      const result = await ReviewService.updateReview('review-1', 'user-1', {
        rating: 4,
      })

      expect(result.rating).toBe(4)
      // Approved review edited should return to PENDING
      expect(result.status).toBe('PENDING')
    })

    it('prevents updating another user review', async () => {
      ;(prisma.productReview.findUnique as any).mockResolvedValue({
        ...mockReview,
        userId: 'other-user',
      })

      await expect(
        ReviewService.updateReview('review-1', 'user-1', { rating: 4 }),
      ).rejects.toThrow(ErrorCode.UNAUTHORIZED.message)
    })

    it('throws when review not found', async () => {
      ;(prisma.productReview.findUnique as any).mockResolvedValue(null)

      await expect(
        ReviewService.updateReview('review-1', 'user-1', { rating: 4 }),
      ).rejects.toThrow()
    })
  })

  describe('deleteReview', () => {
    it('allows the owner to delete their own review', async () => {
      ;(prisma.productReview.findUnique as any).mockResolvedValue({
        id: 'review-1',
        userId: 'user-1',
      })
      ;(prisma.productReview.delete as any).mockResolvedValue({
        id: 'review-1',
      })

      await ReviewService.deleteReview('review-1', 'user-1')

      expect(prisma.productReview.delete).toHaveBeenCalledWith({
        where: { id: 'review-1' },
      })
    })

    it('prevents deleting another user review', async () => {
      ;(prisma.productReview.findUnique as any).mockResolvedValue({
        id: 'review-1',
        userId: 'other-user',
      })

      await expect(
        ReviewService.deleteReview('review-1', 'user-1'),
      ).rejects.toThrow(ErrorCode.UNAUTHORIZED.message)
    })
  })

  describe('getAllReviews', () => {
    const mockRow = {
      id: 'review-1',
      productId: 1,
      userId: 'user-1',
      authorName: null,
      rating: 5,
      title: null,
      comment: 'Great product',
      status: 'PENDING',
      isVerifiedPurchase: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      user: {
        id: 'user-1',
        firstName: 'John',
        lastName: 'Doe',
      },
      product: {
        id: 1,
        title: 'Product',
        slug: 'product',
      },
    }

    it('does not filter by status when it is undefined', async () => {
      ;(prisma.productReview.findMany as any).mockResolvedValue([mockRow])
      ;(prisma.productReview.count as any).mockResolvedValue(1)

      const result = await ReviewService.getAllReviews({})

      expect(prisma.productReview.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: {} }),
      )
      expect(prisma.productReview.count).toHaveBeenCalledWith({ where: {} })
      expect(result.reviews).toHaveLength(1)
      expect(result.pagination.total).toBe(1)
    })

    it('does not send an empty status filter to Prisma', async () => {
      ;(prisma.productReview.findMany as any).mockResolvedValue([mockRow])
      ;(prisma.productReview.count as any).mockResolvedValue(1)

      await ReviewService.getAllReviews({ status: '' as any })

      expect(prisma.productReview.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: {} }),
      )
      expect(prisma.productReview.count).toHaveBeenCalledWith({ where: {} })
    })

    it('filters by a valid status', async () => {
      ;(prisma.productReview.findMany as any).mockResolvedValue([mockRow])
      ;(prisma.productReview.count as any).mockResolvedValue(1)

      await ReviewService.getAllReviews({ status: 'PENDING' })

      expect(prisma.productReview.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { status: 'PENDING' } }),
      )
    })

    it('applies pagination and reports the total pages', async () => {
      ;(prisma.productReview.findMany as any).mockResolvedValue([mockRow])
      ;(prisma.productReview.count as any).mockResolvedValue(23)

      const result = await ReviewService.getAllReviews({ page: 3, limit: 10 })

      expect(prisma.productReview.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 20, take: 10 }),
      )
      expect(result.pagination).toEqual({
        page: 3,
        limit: 10,
        total: 23,
        totalPages: 3,
      })
    })

    it('clamps page and limit to safe values', async () => {
      ;(prisma.productReview.findMany as any).mockResolvedValue([mockRow])
      ;(prisma.productReview.count as any).mockResolvedValue(1)

      await ReviewService.getAllReviews({ page: 0, limit: 1000 })

      expect(prisma.productReview.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 0, take: 50 }),
      )
    })

    it('filters by product, user, rating, and searches comment/author name', async () => {
      ;(prisma.productReview.findMany as any).mockResolvedValue([mockRow])
      ;(prisma.productReview.count as any).mockResolvedValue(1)

      await ReviewService.getAllReviews({
        productId: 5,
        userId: 'user-1',
        rating: 4,
        search: 'خوب',
      })

      expect(prisma.productReview.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            productId: 5,
            userId: 'user-1',
            rating: 4,
            OR: [
              { comment: { contains: 'خوب', mode: 'insensitive' } },
              { authorName: { contains: 'خوب', mode: 'insensitive' } },
            ],
          },
        }),
      )
    })

    it('sorts by rating when requested', async () => {
      ;(prisma.productReview.findMany as any).mockResolvedValue([mockRow])
      ;(prisma.productReview.count as any).mockResolvedValue(1)

      await ReviewService.getAllReviews({ sortBy: 'rating', sortOrder: 'asc' })

      expect(prisma.productReview.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: { rating: 'asc' } }),
      )
    })
  })

  describe('moderateReview', () => {
    it('allows admin to approve a review', async () => {
      ;(prisma.productReview.findUnique as any).mockResolvedValue({
        id: 'review-1',
        status: 'PENDING',
        productId: 1,
      })

      const updatedReview = {
        id: 'review-1',
        status: 'APPROVED',
        user: {
          id: 'user-1',
          firstName: 'John',
          lastName: 'Doe',
        },
      }

      ;(prisma.productReview.update as any).mockResolvedValue(updatedReview)

      const result = await ReviewService.moderateReview('review-1', 'APPROVED')

      expect(result.status).toBe('APPROVED')
    })

    it('throws when review not found', async () => {
      ;(prisma.productReview.findUnique as any).mockResolvedValue(null)

      await expect(
        ReviewService.moderateReview('review-1', 'APPROVED'),
      ).rejects.toThrow()
    })
  })
})
