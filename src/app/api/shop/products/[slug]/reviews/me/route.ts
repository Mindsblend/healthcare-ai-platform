import { NextRequest, NextResponse } from 'next/server'

import { ReviewService } from '@/features/shop/services/ReviewService'
import { requireAuthority } from '@/features/auth/services/sessionService'
import { createDomainError, ErrorCode, isDomainError } from '@/lib/errors'

/**
 * GET /api/shop/products/[slug]/reviews/me
 * Returns the authenticated user's review for a product (any status),
 * or null if they haven't reviewed it.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const session = await requireAuthority({ requiredRole: 'USER' })

    const { slug: rawSlug } = await params
    const slug = decodeURIComponent(rawSlug)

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

    const review = await ReviewService.getUserReviewForProduct(
      session.id,
      product.id
    )

    return NextResponse.json({ review }, { status: 200 })
  } catch (error: any) {
    console.error('[GET user review] error:', error)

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
