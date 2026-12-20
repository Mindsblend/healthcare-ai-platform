import { NextRequest } from 'next/server'

import { beforeEach, describe, expect, it, vi } from 'vitest'

import { createDomainError, ErrorCode } from '@/lib/errors'

const { requireAuthority, getAllReviews } = vi.hoisted(() => ({
  requireAuthority: vi.fn(),
  getAllReviews: vi.fn(),
}))

vi.mock('@/features/auth/services/sessionService', () => ({
  requireAuthority,
}))

vi.mock('@/features/shop/services/ReviewService', () => ({
  ReviewService: {
    getAllReviews,
  },
}))

import { GET } from '@/app/api/admin/reviews/route'

describe('GET /api/admin/reviews', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    requireAuthority.mockResolvedValue({ id: 'admin-1', role: 'ADMIN' })
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('returns reviews without a status filter when none is provided', async () => {
    getAllReviews.mockResolvedValue({
      reviews: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
    })

    const response = await GET(
      new NextRequest('http://localhost/api/admin/reviews?page=1&limit=10'),
    )

    expect(response.status).toBe(200)
    expect(getAllReviews).toHaveBeenCalledWith(
      expect.objectContaining({ status: undefined }),
    )
  })

  it('passes a valid status filter through', async () => {
    getAllReviews.mockResolvedValue({
      reviews: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
    })

    const response = await GET(
      new NextRequest('http://localhost/api/admin/reviews?status=PENDING'),
    )

    expect(response.status).toBe(200)
    expect(getAllReviews).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'PENDING' }),
    )
  })

  it('ignores empty or invalid status filters instead of sending an enum value', async () => {
    getAllReviews.mockResolvedValue({
      reviews: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
    })

    for (const status of ['', 'BOGUS']) {
      const response = await GET(
        new NextRequest(
          `http://localhost/api/admin/reviews?status=${encodeURIComponent(status)}`,
        ),
      )

      expect(response.status).toBe(200)
      expect(getAllReviews).toHaveBeenCalledWith(
        expect.objectContaining({ status: undefined }),
      )
    }
  })

  it('passes filters, pagination, and sorting through to the service', async () => {
    getAllReviews.mockResolvedValue({
      reviews: [],
      pagination: { page: 2, limit: 20, total: 0, totalPages: 0 },
    })

    const response = await GET(
      new NextRequest(
        'http://localhost/api/admin/reviews?productId=10&userId=user-1&rating=4&search=%D8%AE%D9%88%D8%A8&page=2&limit=20&sortBy=rating&sortOrder=asc',
      ),
    )

    expect(response.status).toBe(200)
    expect(getAllReviews).toHaveBeenCalledWith(
      expect.objectContaining({
        productId: 10,
        userId: 'user-1',
        rating: 4,
        search: 'خوب',
        page: 2,
        limit: 20,
        sortBy: 'rating',
        sortOrder: 'asc',
        status: undefined,
      }),
    )
  })

  it('returns 403 when the user is not an admin', async () => {
    requireAuthority.mockRejectedValue(
      createDomainError(ErrorCode.UNAUTHORIZED),
    )

    const response = await GET(
      new NextRequest('http://localhost/api/admin/reviews'),
    )

    expect(response.status).toBe(403)
    expect(getAllReviews).not.toHaveBeenCalled()
  })

  it('returns 500 when listing reviews fails', async () => {
    requireAuthority.mockResolvedValue({ id: 'admin-1', role: 'ADMIN' })
    getAllReviews.mockRejectedValue(new Error('database unavailable'))

    const response = await GET(
      new NextRequest('http://localhost/api/admin/reviews'),
    )

    expect(response.status).toBe(500)
    expect((await response.json()).error.code).toBe('UNKNOWN')
  })
})
