import { NextRequest, NextResponse } from 'next/server'

import { ReviewService } from '@/features/shop/services/ReviewService'
import { requireAuthority } from '@/features/auth/services/sessionService'
import { createDomainError, ErrorCode, isDomainError } from '@/lib/errors'

const MAX_COMMENT_LENGTH = 2000
const MIN_COMMENT_LENGTH = 5
const MAX_TITLE_LENGTH = 100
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
 * GET /api/shop/products/[slug]/reviews
 * Returns approved reviews for a product with pagination and sorting.
 * Query params: page, limit, sortBy (createdAt|rating), sortOrder (asc|desc)
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug: rawSlug } = await params
    const slug = decodeURIComponent(rawSlug)

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') ?? '1', 10)
    const limit = parseInt(searchParams.get('limit') ?? '10', 10)
    const sortBy = searchParams.get('sortBy') ?? 'createdAt'
    const sortOrder = searchParams.get('sortOrder') ?? 'desc'

    // We need the productId. Look up the product by slug first.
    const { prisma } = await import('@/lib/prisma')
    const product = await prisma.product.findUnique({
      where: { slug },
      select: { id: true },
    })

    if (!product) {
      return NextResponse.json(
        { error: createDomainError(ErrorCode.INVALID_INPUT, { message: 'محصول یافت نشد' }) },
        { status: 404 }
      )
    }

    const result = await ReviewService.getProductReviews(product.id, {
      page: isNaN(page) ? 1 : page,
      limit: isNaN(limit) ? 10 : limit,
      sortBy: sortBy === 'rating' ? 'rating' : 'createdAt',
      sortOrder: sortOrder === 'asc' ? 'asc' : 'desc',
    })

    return NextResponse.json(result, { status: 200 })
  } catch (error) {
    console.error('[GET product reviews] error:', error)
    return NextResponse.json(
      { error: createDomainError(ErrorCode.UNKNOWN) },
      { status: 500 }
    )
  }
}

/**
 * POST /api/shop/products/[slug]/reviews
 * Creates a new review for the authenticated user.
 * Body: { rating, title?, comment }
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const session = await requireAuthority({ requiredRole: 'USER' })

    // Resolve the product from the URL slug instead of trusting a client id.
    const { prisma } = await import('@/lib/prisma')

    const { slug: rawSlug } = await params
    const slug = decodeURIComponent(rawSlug)

    const product = await prisma.product.findUnique({
      where: { slug },
      select: { id: true },
    })

    if (!product) {
      return NextResponse.json(
        {
          error: createDomainError(ErrorCode.INVALID_INPUT, {
            message: 'محصول یافت نشد',
          }),
        },
        { status: 404 }
      )
    }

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

    const validatedRating = validateRating(rating)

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

    const review = await ReviewService.createReview(session.id, {
      productId: product.id,
      authorName: typeof authorName === 'string' ? authorName : null,
      rating: validatedRating,
      title: typeof title === 'string' ? title : null,
      comment,
    })

    return NextResponse.json(
      {
        success: true,
        review,
        message:
          'نظر شما با موفقیت ثبت شد و پس از بررسی توسط مدیریت، عمومی خواهد شد.',
      },
      { status: 201 }
    )
  } catch (error: any) {
    console.error('[POST product review] error:', error)

    if (isDomainError(error)) {
      return NextResponse.json(
        { error: { code: error.code, message: error.message, meta: error.meta } },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: createDomainError(ErrorCode.UNKNOWN) },
      { status: 500 }
    )
  }
}
