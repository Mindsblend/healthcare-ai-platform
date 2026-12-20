import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ReviewService } from '@/features/shop/services/ReviewService'
import ProductBreadcrumbs from '@/components/domain/shop/product/ProductBreadcrumbs'
import { JsonLd } from '@/components/seo/JsonLd'
import {
  buildProductMetadata,
  buildProductNotFoundMetadata,
  buildProductStructuredData,
  productCanonicalUrl,
} from '@/lib/product-seo'

import { getProductForProductPage } from './productData'

export const dynamic = 'force-dynamic'

type Props = {
  children: React.ReactNode
  params: Promise<{
    slug: string
  }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params

  const product = await getProductForProductPage(slug)

  // Invalid/inactive slugs must not be indexed.
  if (!product) {
    return buildProductNotFoundMetadata()
  }

  return buildProductMetadata(product)
}

export default async function ProductLayout({ children, params }: Props) {
  const { slug } = await params

  const product = await getProductForProductPage(slug)

  // Return a real 404 status instead of rendering an empty 200 page.
  if (!product) notFound()

  const productUrl = productCanonicalUrl(product.slug)

  // Fetch approved reviews for structured data in parallel with the render.
  // Only approved reviews are included, matching what is publicly visible.
  const [reviewSummary, approvedReviews] = await Promise.all([
    ReviewService.getProductReviewSummary(product.id).catch(() => null),
    (async () => {
      const result = await ReviewService.getProductReviews(product.id, {
        page: 1,
        limit: 10,
        sortBy: 'createdAt',
        sortOrder: 'desc',
      })
      return result.reviews.map((review) => ({
        author:
          review.authorName?.trim() ||
          [review.user?.firstName, review.user?.lastName]
            .filter(Boolean)
            .join(' ')
            .trim() ||
          'کاربر',
        datePublished: review.createdAt.toISOString(),
        reviewRating: {
          ratingValue: review.rating,
        },
        reviewBody: review.comment,
        ...(review.title ? { name: review.title } : {}),
      }))
    })().catch(() => [] as never[]),
  ])

  const seoProduct = {
    ...product,
    reviewSummary:
      reviewSummary && reviewSummary.reviewCount > 0
        ? {
            averageRating: reviewSummary.averageRating,
            reviewCount: reviewSummary.reviewCount,
            ratingDistribution: reviewSummary.ratingDistribution.map((d) => ({
              rating: d.rating,
              count: d.count,
            })),
          }
        : null,
    approvedReviews:
      approvedReviews && approvedReviews.length > 0
        ? (approvedReviews as Array<{
            author: string
            datePublished: string
            reviewRating: { ratingValue: number }
            reviewBody: string
            name?: string
          }>)
        : null,
  }

  return (
    <>
      <JsonLd data={buildProductStructuredData(seoProduct, productUrl)} />

      <ProductBreadcrumbs title={product.title} category={product.category} />

      {children}
    </>
  )
}
