import { NextRequest, NextResponse } from 'next/server'

import { ReviewService } from '@/features/shop/services/ReviewService'
import { requireAuthority } from '@/features/auth/services/sessionService'
import { createDomainError, ErrorCode, isDomainError } from '@/lib/errors'

/**
 * GET /api/admin/reviews
 * Admin: Get all reviews with filtering, search, and pagination.
 * Query params: productId, userId, rating, status, search, page, limit, sortBy, sortOrder
 */
export async function GET(request: NextRequest) {
  try {
    await requireAuthority({ requiredRole: 'ADMIN' })

    const { searchParams } = new URL(request.url)

    const productId = searchParams.get('productId')
    const userId = searchParams.get('userId')
    const rating = searchParams.get('rating')
    const rawStatus = searchParams.get('status')
    const search = searchParams.get('search')
    const page = parseInt(searchParams.get('page') ?? '1', 10)
    const limit = parseInt(searchParams.get('limit') ?? '10', 10)
    const sortBy = searchParams.get('sortBy') ?? 'createdAt'
    const sortOrder = searchParams.get('sortOrder') ?? 'desc'

    const reviewStatus =
      rawStatus === 'PENDING' ||
      rawStatus === 'APPROVED' ||
      rawStatus === 'REJECTED'
        ? rawStatus
        : undefined

    const result = await ReviewService.getAllReviews({
      productId: productId ? parseInt(productId, 10) : undefined,
      userId: userId || undefined,
      rating: rating ? parseInt(rating, 10) : undefined,
      status: reviewStatus,
      search: search || undefined,
      page: isNaN(page) ? 1 : page,
      limit: isNaN(limit) ? 10 : limit,
      sortBy: sortBy === 'rating' ? 'rating' : 'createdAt',
      sortOrder: sortOrder === 'asc' ? 'asc' : 'desc',
    })

    return NextResponse.json(result, { status: 200 })
  } catch (error: any) {
    console.error('[GET admin reviews] error:', error)

    if (isDomainError(error)) {
      return NextResponse.json(
        {
          error: { code: error.code, message: error.message, meta: error.meta },
        },
        { status: error.code === 'UNAUTHORIZED' ? 403 : 400 },
      )
    }

    return NextResponse.json(
      { error: createDomainError(ErrorCode.UNKNOWN) },
      { status: 500 },
    )
  }
}
