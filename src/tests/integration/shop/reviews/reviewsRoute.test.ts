import { describe, expect, it, vi, beforeEach } from 'vitest'
import { createDomainError, ErrorCode } from '@/lib/errors'

const { requireAuthority: requireAuthorityMock } = vi.hoisted(() => ({
  requireAuthority: vi.fn(),
}))

const {
  createReview: createReviewMock,
  getProductReviews: getProductReviewsMock,
  getProductReviewSummary: getProductReviewSummaryMock,
  updateReview: updateReviewMock,
  deleteReview: deleteReviewMock,
} = vi.hoisted(() => ({
  createReview: vi.fn(),
  getProductReviews: vi.fn(),
  getProductReviewSummary: vi.fn(),
  updateReview: vi.fn(),
  deleteReview: vi.fn(),
}))

vi.mock('@/features/auth/services/sessionService', () => ({
  requireAuthority: requireAuthorityMock,
}))

vi.mock('@/features/shop/services/ReviewService', () => ({
  ReviewService: {
    createReview: createReviewMock,
    getProductReviews: getProductReviewsMock,
    getProductReviewSummary: getProductReviewSummaryMock,
    updateReview: updateReviewMock,
    deleteReview: deleteReviewMock,
  },
}))

vi.mock('@/lib/prisma', () => {
  const mockPrisma = {
    product: {
      findUnique: vi.fn(),
    },
  }
  return { prisma: mockPrisma }
})

import { prisma } from '@/lib/prisma'

import { POST } from '@/app/api/shop/products/[slug]/reviews/route'
import { GET as getSummary } from '@/app/api/shop/products/[slug]/reviews/summary/route'
import {
  PATCH as patchReview,
  DELETE as deleteReview,
} from '@/app/api/shop/reviews/[reviewId]/route'

describe('Reviews API Routes', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('POST /api/shop/products/[slug]/reviews', () => {
    it('creates a review for an authenticated user using the slug-resolved product id', async () => {
      requireAuthorityMock.mockResolvedValue({
        id: 'user-1',
        role: 'USER',
      })
      ;(prisma.product.findUnique as any).mockResolvedValue({ id: 1 })

      createReviewMock.mockResolvedValue({
        id: 'review-1',
        productId: 1,
        userId: 'user-1',
        authorName: 'سارا محمدی',
        rating: 5,
        status: 'PENDING',
      })

      const request = {
        json: async () => ({
          authorName: 'سارا محمدی',
          rating: 5,
          comment: 'این محصول عالی است و به آن راضی هستم.',
        }),
      } as any

      const params = Promise.resolve({ slug: 'test-product' })

      const response = await POST(request as any, { params } as any)

      expect(requireAuthorityMock).toHaveBeenCalledWith({
        requiredRole: 'USER',
      })
      expect(createReviewMock).toHaveBeenCalledWith('user-1', {
        productId: 1,
        authorName: 'سارا محمدی',
        rating: 5,
        title: null,
        comment: 'این محصول عالی است و به آن راضی هستم.',
      })

      const body = await response.json()
      expect(response.status).toBe(201)
      expect(body.success).toBe(true)
      expect(body.review.id).toBe('review-1')
    })

    it('returns 400 when user is not authenticated', async () => {
      requireAuthorityMock.mockRejectedValue(
        createDomainError(ErrorCode.UNAUTHORIZED)
      )

      const request = {
        json: async () => ({
          authorName: 'سارا محمدی',
          rating: 5,
          comment: 'نظر تست',
        }),
      } as any

      const params = Promise.resolve({ slug: 'test-product' })

      const response = await POST(request as any, { params } as any)

      expect(response.status).toBe(400)
    })

    it('returns 404 when product does not exist', async () => {
      requireAuthorityMock.mockResolvedValue({
        id: 'user-1',
        role: 'USER',
      })
      ;(prisma.product.findUnique as any).mockResolvedValue(null)

      const request = {
        json: async () => ({
          authorName: 'سارا محمدی',
          rating: 5,
          comment: 'نظر تست',
        }),
      } as any

      const params = Promise.resolve({ slug: 'missing-product' })

      const response = await POST(request as any, { params } as any)

      expect(response.status).toBe(404)
      expect(createReviewMock).not.toHaveBeenCalled()
    })

    it('returns 400 for invalid rating', async () => {
      requireAuthorityMock.mockResolvedValue({
        id: 'user-1',
        role: 'USER',
      })
      ;(prisma.product.findUnique as any).mockResolvedValue({ id: 1 })

      const request = {
        json: async () => ({
          authorName: 'سارا محمدی',
          rating: 10,
          comment: 'نظر تست',
        }),
      } as any

      const params = Promise.resolve({ slug: 'test-product' })

      const response = await POST(request as any, { params } as any)

      expect(response.status).toBe(400)
      expect(createReviewMock).not.toHaveBeenCalled()
    })
  })

  describe('GET /api/shop/products/[slug]/reviews/summary', () => {
    it('returns rating summary for a product', async () => {
      ;(prisma.product.findUnique as any).mockResolvedValue({
        id: 1,
        slug: 'test-product',
      })

      getProductReviewSummaryMock.mockResolvedValue({
        averageRating: 4.5,
        reviewCount: 4,
        ratingDistribution: [
          { rating: 5, count: 2, percentage: 50 },
          { rating: 4, count: 2, percentage: 50 },
        ],
      })

      const request = new Request('http://localhost/test')

      const params = Promise.resolve({ slug: 'test-product' })

      const response = await getSummary(request as any, { params } as any)

      expect(getProductReviewSummaryMock).toHaveBeenCalledWith(1)
      expect(response.status).toBe(200)

      const body = await response.json()
      expect(body.averageRating).toBe(4.5)
      expect(body.reviewCount).toBe(4)
    })
  })

  describe('PATCH /api/shop/reviews/[reviewId]', () => {
    it('updates a review for its owner', async () => {
      requireAuthorityMock.mockResolvedValue({
        id: 'user-1',
        role: 'USER',
      })

      updateReviewMock.mockResolvedValue({
        id: 'review-1',
        rating: 4,
        status: 'PENDING',
      })

      const request = {
        json: async () => ({ rating: 4 }),
      } as any

      const params = Promise.resolve({ reviewId: 'review-1' })

      const response = await patchReview(request as any, { params } as any)

      expect(updateReviewMock).toHaveBeenCalledWith('review-1', 'user-1', {
        rating: 4,
      })
      expect(response.status).toBe(200)

      const body = await response.json()
      expect(body.success).toBe(true)
    })

    it('returns 403 for unauthorized access', async () => {
      requireAuthorityMock.mockRejectedValue(
        createDomainError(ErrorCode.UNAUTHORIZED)
      )

      const request = {
        json: async () => ({ rating: 4 }),
      } as any

      const params = Promise.resolve({ reviewId: 'review-1' })

      const response = await patchReview(request as any, { params } as any)

      expect(response.status).toBe(403)
    })
  })

  describe('DELETE /api/shop/reviews/[reviewId]', () => {
    it('deletes a review for its owner', async () => {
      requireAuthorityMock.mockResolvedValue({
        id: 'user-1',
        role: 'USER',
      })

      deleteReviewMock.mockResolvedValue(undefined)

      const request = new Request('http://localhost/test')

      const params = Promise.resolve({ reviewId: 'review-1' })

      const response = await deleteReview(request as any, { params } as any)

      expect(deleteReviewMock).toHaveBeenCalledWith('review-1', 'user-1')
      expect(response.status).toBe(200)

      const body = await response.json()
      expect(body.success).toBe(true)
    })
  })
})
