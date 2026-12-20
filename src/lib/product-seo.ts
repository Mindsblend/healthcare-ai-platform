import type { Metadata } from 'next'

import {
  getVisibleProductFaqs,
  normalizeProductTitle,
  resolveProductPricing,
} from '@/features/shop/productDisplay'
import type { FaqType } from '@/features/shop/shop.types'
import {
  absoluteUrl,
  pageMetadata,
  plainText,
  siteName,
  siteUrl,
} from '@/lib/seo'

/** Product prices are stored in Toman; 1 Toman = 10 Rial. */
const TOMAN_TO_RIAL = 10

/**
 * ISO 4217 code for the official Iranian currency. The storefront displays
 * Toman, so the structured-data amount is converted to Rial (the ISO unit)
 * instead of relabelling Toman amounts as Rial.
 */
export const PRODUCT_PRICE_CURRENCY = 'IRR'

export type ProductSeoSource = {
  title: string
  slug: string
  description?: string | null
  solution?: string | null
  image?: string | null
  price: number
  discount?: number | null
  discountedPrice?: number | null
  isActive?: boolean
  category?: { id: number; name: string } | null
  faqs?: FaqType[] | null
  reviewSummary?: {
    averageRating: number
    reviewCount: number
    ratingDistribution: { rating: number; count: number }[]
  } | null
  approvedReviews?: {
    author: string
    datePublished: string
    reviewRating: { ratingValue: number }
    reviewBody: string
    name?: string
  }[] | null
}

type JsonLdNode = Record<string, unknown>

export function productPath(slug: string) {
  return `/products/${encodeURIComponent(slug.trim())}`
}

export function productCanonicalUrl(slug: string) {
  return absoluteUrl(productPath(slug))
}

/** Category navigation currently uses the filtered products listing. */
export function productCategoryPath(categoryId: number) {
  return `/products?categoryId=${categoryId}`
}

export function tomanToRial(toman: number) {
  return Math.round(toman * TOMAN_TO_RIAL)
}

export function buildProductMetadata(product: ProductSeoSource): Metadata {
  const productTitle = normalizeProductTitle(product.title)

  const title = `قیمت و خرید ${productTitle}`

  const description =
    plainText(product.description || product.solution || '', 160) ||
    `قیمت و خرید ${productTitle} از ${siteName}`

  const metadata = pageMetadata({
    title,
    description,
    path: productPath(product.slug),
    image: product.image,
    imageAlt: `تصویر ${productTitle}`,
  })

  return {
    ...metadata,

    // The intermediate /products layout defines a plain title, so the root
    // title template is no longer available at this depth. Use an absolute
    // title to guarantee a single, consistent brand suffix.
    title: {
      absolute: `${title} | ${siteName}`,
    },

    // Product imagery is valuable in search results, so opt in to large
    // previews while keeping the page indexable and links followable.
    robots: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  }
}

export function buildProductNotFoundMetadata(): Metadata {
  return {
    title: 'محصول پیدا نشد',
    robots: {
      index: false,
      follow: false,
    },
  }
}

export function buildProductJsonLd(
  product: ProductSeoSource,
  url: string,
): JsonLdNode | null {
  const { finalPrice } = resolveProductPricing(product)

  if (!Number.isFinite(finalPrice) || finalPrice < 0) {
    return null
  }

  const description = plainText(
    product.description || product.solution || '',
    5000,
  )

  const image = product.image?.trim() ? [absoluteUrl(product.image)] : undefined

  const reviewSummary = product.reviewSummary

  const aggregateRating =
    reviewSummary && reviewSummary.reviewCount > 0
      ? {
          '@type': 'AggregateRating',
          ratingValue: reviewSummary.averageRating,
          ratingCount: reviewSummary.reviewCount,
          bestRating: 5,
          worstRating: 1,
        }
      : undefined

  const reviews =
    product.approvedReviews && product.approvedReviews.length > 0
      ? product.approvedReviews.map((review) => ({
          '@type': 'Review',
          author: {
            '@type': 'Person',
            name: review.author,
          },
          datePublished: review.datePublished,
          reviewRating: {
            '@type': 'Rating',
            ratingValue: review.reviewRating.ratingValue,
            bestRating: 5,
            worstRating: 1,
          },
          reviewBody: review.reviewBody,
          ...(review.name ? { name: review.name } : {}),
          publisher: {
            '@type': 'Organization',
            name: siteName,
          },
        }))
      : undefined

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',

    name: normalizeProductTitle(product.title),

    ...(description ? { description } : {}),
    ...(image ? { image } : {}),

    url,

    ...(product.category?.name ? { category: product.category.name } : {}),

    ...(aggregateRating ? { aggregateRating } : {}),
    ...(reviews ? { review: reviews } : {}),

    // No SKU or brand field exists in the database, so those properties are
    // intentionally omitted instead of being derived from an internal id.

    offers: {
      '@type': 'Offer',
      url,
      price: String(tomanToRial(finalPrice)),
      priceCurrency: PRODUCT_PRICE_CURRENCY,

      // The database has no inventory field. Only active products are
      // retrievable and orderable, so listing status is the only availability
      // signal the storefront can truthfully expose.
      ...(product.isActive === false
        ? {}
        : { availability: 'https://schema.org/InStock' }),

      itemCondition: 'https://schema.org/NewCondition',

      seller: {
        '@type': 'Organization',
        name: siteName,
        url: siteUrl,
      },
    },
  }
}

export function buildProductBreadcrumbJsonLd(
  product: ProductSeoSource,
  url: string,
): JsonLdNode {
  const items: Array<{ name: string; item: string }> = [
    { name: 'خانه', item: absoluteUrl('/') },
    { name: 'محصولات', item: absoluteUrl('/products') },
  ]

  if (product.category?.id && product.category.name) {
    items.push({
      name: product.category.name.trim(),
      item: absoluteUrl(productCategoryPath(product.category.id)),
    })
  }

  items.push({
    name: normalizeProductTitle(product.title),
    item: url,
  })

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((entry, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: entry.name,
      item: entry.item,
    })),
  }
}

export function buildProductFaqJsonLd(
  faqs: ProductSeoSource['faqs'],
): JsonLdNode | null {
  const visibleFaqs = getVisibleProductFaqs(faqs)

  if (visibleFaqs.length === 0) return null

  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: visibleFaqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  }
}

export function buildProductStructuredData(
  product: ProductSeoSource,
  url: string,
): JsonLdNode[] {
  return [
    buildProductJsonLd(product, url),
    buildProductBreadcrumbJsonLd(product, url),
    buildProductFaqJsonLd(product.faqs),
  ].filter((node): node is JsonLdNode => node !== null)
}
