import { NextResponse } from 'next/server'

import { ReviewService } from '@/features/shop/services/ReviewService'
import { createDomainError, ErrorCode } from '@/lib/errors'

/**
 * GET /api/shop/products/[slug]/reviews/summary
 * Returns the rating summary (average rating, count, distribution) for a product.
 * Only APPROVED reviews are included.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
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

    const summary = await ReviewService.getProductReviewSummary(product.id)

    return NextResponse.json(summary, { status: 200 })
  } catch (error) {
    console.error('[GET product review summary] error:', error)
    return NextResponse.json(
      { error: createDomainError(ErrorCode.UNKNOWN) },
      { status: 500 }
    )
  }
}
