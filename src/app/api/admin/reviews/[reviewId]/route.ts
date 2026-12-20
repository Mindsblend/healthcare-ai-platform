import { NextRequest, NextResponse } from 'next/server'

import { ReviewService } from '@/features/shop/services/ReviewService'
import { requireAuthority } from '@/features/auth/services/sessionService'
import { createDomainError, ErrorCode, isDomainError } from '@/lib/errors'

/**
 * PATCH /api/admin/reviews/[reviewId]
 * Admin: Approve or reject a review.
 * Body: { status: 'APPROVED' | 'REJECTED' }
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ reviewId: string }> }
) {
  try {
    await requireAuthority({ requiredRole: 'ADMIN' })
    const { reviewId } = await params

    const body = await request.json()
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      throw createDomainError(ErrorCode.INVALID_INPUT)
    }

    const { status } = body as { status?: string }

    if (status !== 'APPROVED' && status !== 'REJECTED') {
      throw createDomainError(ErrorCode.INVALID_INPUT, {
        field: 'status',
        message: 'وضعیت باید APPROVED یا REJECTED باشد',
      })
    }

    const review = await ReviewService.moderateReview(reviewId, status)

    return NextResponse.json(
      {
        success: true,
        review,
        message:
          status === 'APPROVED'
            ? 'نظر با موفقیت تایید شد.'
            : 'نظر با موفقیت رد شد.',
      },
      { status: 200 }
    )
  } catch (error: any) {
    console.error('[PATCH admin review] error:', error)

    if (isDomainError(error)) {
      return NextResponse.json(
        { error: { code: error.code, message: error.message, meta: error.meta } },
        { status: error.code === 'UNAUTHORIZED' ? 403 : 400 }
      )
    }

    return NextResponse.json(
      { error: createDomainError(ErrorCode.UNKNOWN) },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/admin/reviews/[reviewId]
 * Admin: Delete a review.
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ reviewId: string }> }
) {
  try {
    await requireAuthority({ requiredRole: 'ADMIN' })
    const { reviewId } = await params

    await ReviewService.deleteReviewAdmin(reviewId)

    return NextResponse.json(
      { success: true, message: 'نظر با موفقیت حذف شد.' },
      { status: 200 }
    )
  } catch (error: any) {
    console.error('[DELETE admin review] error:', error)

    if (isDomainError(error)) {
      return NextResponse.json(
        { error: { code: error.code, message: error.message, meta: error.meta } },
        { status: error.code === 'UNAUTHORIZED' ? 403 : 400 }
      )
    }

    return NextResponse.json(
      { error: createDomainError(ErrorCode.UNKNOWN) },
      { status: 500 }
    )
  }
}
