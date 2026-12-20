import { NextRequest, NextResponse } from 'next/server'

import { ReviewService } from '@/features/shop/services/ReviewService'
import { requireAuthority } from '@/features/auth/services/sessionService'
import { createDomainError, ErrorCode, isDomainError } from '@/lib/errors'

const MAX_TITLE_LENGTH = 100
const MAX_COMMENT_LENGTH = 2000
const MIN_COMMENT_LENGTH = 5
const MAX_AUTHOR_NAME_LENGTH = 60

function validateRating(rating: unknown): number {
  if (typeof rating !== 'number' || !Number.isInteger(rating)) {
    throw createDomainError(ErrorCode.INVALID_INPUT, {
      field: 'rating',
      message: 'امتیاز باید یک عدد صحیح بین ۱ تا ۵ باشد',
    })
  }
  if (rating < 1 || rating > 5) {
    throw createDomainError(ErrorCode.INVALID_INPUT, {
      field: 'rating',
      message: 'امتیاز باید بین ۱ تا ۵ باشد',
    })
  }
  return rating
}

/**
 * PATCH /api/shop/reviews/[reviewId]
 * Updates the authenticated user's own review.
 * Body: { rating?, title?, comment? }
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ reviewId: string }> }
) {
  try {
    const session = await requireAuthority({ requiredRole: 'USER' })
    const { reviewId } = await params

    const body = await request.json()
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      throw createDomainError(ErrorCode.INVALID_INPUT)
    }

    const { authorName, rating, title, comment } = body as {
      authorName?: unknown
      rating?: unknown
      title?: unknown
      comment?: unknown
    }

    let validatedRating: number | undefined
    if (rating !== undefined) {
      validatedRating = validateRating(rating)
    }

    if (
      authorName !== undefined &&
      authorName !== null &&
      typeof authorName !== 'string'
    ) {
      throw createDomainError(ErrorCode.INVALID_INPUT, {
        field: 'authorName',
        message: 'نام نمایشی نامعتبر است',
      })
    }

    if (
      typeof authorName === 'string' &&
      authorName.trim().length > MAX_AUTHOR_NAME_LENGTH
    ) {
      throw createDomainError(ErrorCode.INVALID_INPUT, {
        field: 'authorName',
        message: 'نام نمایشی نمی‌تواند بیش از ۶۰ کاراکتر باشد',
      })
    }

    if (
      title !== undefined &&
      title !== null &&
      typeof title !== 'string'
    ) {
      throw createDomainError(ErrorCode.INVALID_INPUT, {
        field: 'title',
        message: 'عنوان نظر نامعتبر است',
      })
    }

    if (
      title !== null &&
      title !== undefined &&
      typeof title === 'string' &&
      title.trim().length > MAX_TITLE_LENGTH
    ) {
      throw createDomainError(ErrorCode.INVALID_INPUT, {
        field: 'title',
        message: 'عنوان نظر نمی‌تواند بیش از ۱۰۰ کاراکتر باشد',
      })
    }

    if (comment !== undefined) {
      if (typeof comment !== 'string' || comment.trim().length < MIN_COMMENT_LENGTH) {
        throw createDomainError(ErrorCode.INVALID_INPUT, {
          field: 'comment',
          message: 'نظر باید حداقل ۵ کاراکتر باشد',
        })
      }
      if (comment.trim().length > MAX_COMMENT_LENGTH) {
        throw createDomainError(ErrorCode.INVALID_INPUT, {
          field: 'comment',
          message: 'نظر نمی‌تواند بیش از ۲۰۰۰ کاراکتر باشد',
        })
      }
    }

    const review = await ReviewService.updateReview(reviewId, session.id, {
      ...(authorName !== undefined
        ? { authorName: authorName as string | null }
        : {}),
      ...(validatedRating !== undefined ? { rating: validatedRating } : {}),
      ...(title !== undefined ? { title } : {}),
      ...(comment !== undefined ? { comment } : {}),
    })

    return NextResponse.json(
      {
        success: true,
        review,
        message:
          review.status === 'PENDING'
            ? 'نظر شما ویرایش شد و پس از بررسی توسط مدیریت، عمومی خواهد شد.'
            : 'نظر شما با موفقیت ویرایش شد.',
      },
      { status: 200 }
    )
  } catch (error: any) {
    console.error('[PATCH review] error:', error)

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
 * DELETE /api/shop/reviews/[reviewId]
 * Deletes the authenticated user's own review.
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ reviewId: string }> }
) {
  try {
    const session = await requireAuthority({ requiredRole: 'USER' })
    const { reviewId } = await params

    await ReviewService.deleteReview(reviewId, session.id)

    return NextResponse.json(
      { success: true, message: 'نظر شما با موفقیت حذف شد.' },
      { status: 200 }
    )
  } catch (error: any) {
    console.error('[DELETE review] error:', error)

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
