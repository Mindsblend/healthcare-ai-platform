import { describe, expect, it } from 'vitest'

import {
  buildProductBreadcrumbJsonLd,
  buildProductFaqJsonLd,
  buildProductJsonLd,
  buildProductMetadata,
  buildProductStructuredData,
  productCanonicalUrl,
  tomanToRial,
} from '@/lib/product-seo'

const baseProduct = {
  title: '  عسل  طبیعی ',
  slug: 'asal-tabiei',
  description: 'عسل طبیعی و خالص',
  price: 250_000,
  discount: 20,
  discountedPrice: 200_000,
  isActive: true,
  category: { id: 3, name: 'عسل' },
  faqs: [{ id: 1, question: 'عسل طبیعی است؟', answer: 'بله' }],
}

describe('productCanonicalUrl', () => {
  it('encodes the slug and resolves it against the site URL', () => {
    expect(productCanonicalUrl('عسل طبیعی')).toContain(
      '/products/%D8%B9%D8%B3%D9%84%20%D8%B7%D8%A8%DB%8C%D8%B9%DB%8C',
    )
  })
})

describe('tomanToRial', () => {
  it('converts Toman prices to Rial', () => {
    expect(tomanToRial(250_000)).toBe(2_500_000)
  })
})

describe('buildProductMetadata', () => {
  it('builds an indexable Persian metadata payload', () => {
    const metadata = buildProductMetadata(baseProduct)

    expect(metadata.title).toEqual({
      absolute: 'قیمت و خرید عسل طبیعی | دیجی سلامت',
    })
    expect(metadata.alternates?.canonical).toContain('/products/asal-tabiei')
    expect(metadata.robots).toMatchObject({
      index: true,
      follow: true,
      'max-image-preview': 'large',
    })
    expect(metadata.openGraph?.locale).toBe('fa_IR')
  })
})

describe('buildProductJsonLd', () => {
  it('uses the final (discounted) price in Rial', () => {
    const jsonLd = buildProductJsonLd(
      baseProduct,
      'https://digisalamat.life/products/asal-tabiei',
    ) as any

    expect(jsonLd['@type']).toBe('Product')
    expect(jsonLd.name).toBe('عسل طبیعی')
    expect(jsonLd.offers).toMatchObject({
      price: '2000000',
      priceCurrency: 'IRR',
      availability: 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
    })
  })

  it('omits properties the database cannot support', () => {
    const jsonLd = buildProductJsonLd(
      { ...baseProduct, image: '' },
      'https://digisalamat.life/products/asal-tabiei',
    ) as any

    expect(jsonLd).not.toHaveProperty('sku')
    expect(jsonLd).not.toHaveProperty('brand')
    expect(jsonLd).not.toHaveProperty('aggregateRating')
    expect(jsonLd).not.toHaveProperty('review')
    expect(jsonLd).not.toHaveProperty('image')
  })

  it('returns null for an invalid price', () => {
    expect(
      buildProductJsonLd(
        { ...baseProduct, price: Number.NaN },
        'https://digisalamat.life/products/asal-tabiei',
      ),
    ).toBeNull()
  })
})

describe('buildProductBreadcrumbJsonLd', () => {
  it('includes the category listing between products and the product', () => {
    const jsonLd = buildProductBreadcrumbJsonLd(
      baseProduct,
      'https://digisalamat.life/products/asal-tabiei',
    ) as any

    expect(jsonLd['@type']).toBe('BreadcrumbList')
    expect(jsonLd.itemListElement).toHaveLength(4)
    expect(jsonLd.itemListElement[2]).toMatchObject({
      position: 3,
      name: 'عسل',
      item: 'https://digisalamat.life/products?categoryId=3',
    })
  })
})

describe('buildProductFaqJsonLd', () => {
  it('returns null when there are no visible FAQs', () => {
    expect(buildProductFaqJsonLd([])).toBeNull()
    expect(buildProductFaqJsonLd(null)).toBeNull()
  })

  it('matches the visible FAQ subset without truncating answers', () => {
    const longAnswer = 'پاسخ کامل '.repeat(200)
    const faqs = Array.from({ length: 8 }, (_, index) => ({
      id: index + 1,
      question: `سوال ${index + 1}`,
      answer: index === 0 ? longAnswer : `پاسخ ${index + 1}`,
    }))

    const jsonLd = buildProductFaqJsonLd(faqs) as any

    expect(jsonLd['@type']).toBe('FAQPage')
    expect(jsonLd.mainEntity).toHaveLength(6)
    expect(jsonLd.mainEntity[0].acceptedAnswer.text).toBe(longAnswer.trim())
  })
})

describe('buildProductStructuredData', () => {
  it('emits product, breadcrumb and FAQ data without duplicates', () => {
    const nodes = buildProductStructuredData(
      baseProduct,
      'https://digisalamat.life/products/asal-tabiei',
    ) as any[]

    expect(nodes.map((node) => node['@type'])).toEqual([
      'Product',
      'BreadcrumbList',
      'FAQPage',
    ])
  })

  it('omits FAQ data when the product has no FAQs', () => {
    const nodes = buildProductStructuredData(
      { ...baseProduct, faqs: [] },
      'https://digisalamat.life/products/asal-tabiei',
    ) as any[]

    expect(nodes.map((node) => node['@type'])).toEqual([
      'Product',
      'BreadcrumbList',
    ])
  })
})

describe('buildProductJsonLd with reviews', () => {
  const productWithReviews = {
    ...baseProduct,
    reviewSummary: {
      averageRating: 4.5,
      reviewCount: 4,
      ratingDistribution: [
        { rating: 5, count: 2 },
        { rating: 4, count: 2 },
      ],
    },
    approvedReviews: [
      {
        author: 'کاربر یک',
        datePublished: '2026-09-29T10:00:00Z',
        reviewRating: { ratingValue: 5 },
        reviewBody: 'محصول عالی است.',
        name: 'بسیار خوب',
      },
      {
        author: 'کاربر دو',
        datePublished: '2026-09-28T10:00:00Z',
        reviewRating: { ratingValue: 4 },
        reviewBody: 'خوب بود اما قیمت کمی بالا است.',
      },
    ],
  }

  it('includes aggregateRating when approved reviews exist', () => {
    const jsonLd = buildProductJsonLd(
      productWithReviews,
      'https://digisalamat.life/products/asal-tabiei',
    ) as any

    expect(jsonLd.aggregateRating).toMatchObject({
      '@type': 'AggregateRating',
      ratingValue: 4.5,
      ratingCount: 4,
      bestRating: 5,
      worstRating: 1,
    })
  })

  it('includes individual review data', () => {
    const jsonLd = buildProductJsonLd(
      productWithReviews,
      'https://digisalamat.life/products/asal-tabiei',
    ) as any

    expect(jsonLd.review).toHaveLength(2)
    expect(jsonLd.review[0]).toMatchObject({
      '@type': 'Review',
      author: {
        '@type': 'Person',
        name: 'کاربر یک',
      },
      datePublished: '2026-09-29T10:00:00Z',
      reviewRating: {
        '@type': 'Rating',
        ratingValue: 5,
        bestRating: 5,
        worstRating: 1,
      },
      reviewBody: 'محصول عالی است.',
      name: 'بسیار خوب',
    })
  })

  it('omits aggregateRating when there are no reviews', () => {
    const jsonLd = buildProductJsonLd(
      { ...baseProduct, reviewSummary: null },
      'https://digisalamat.life/products/asal-tabiei',
    ) as any

    expect(jsonLd).not.toHaveProperty('aggregateRating')
    expect(jsonLd).not.toHaveProperty('review')
  })

  it('omits aggregateRating when reviewCount is zero', () => {
    const jsonLd = buildProductJsonLd(
      {
        ...baseProduct,
        reviewSummary: {
          averageRating: 0,
          reviewCount: 0,
          ratingDistribution: [],
        },
      },
      'https://digisalamat.life/products/asal-tabiei',
    ) as any

    expect(jsonLd).not.toHaveProperty('aggregateRating')
    expect(jsonLd).not.toHaveProperty('review')
  })

  it('omits review when no approved reviews are provided', () => {
    const jsonLd = buildProductJsonLd(
      {
        ...baseProduct,
        reviewSummary: {
          averageRating: 4.5,
          reviewCount: 4,
          ratingDistribution: [{ rating: 5, count: 4 }],
        },
        approvedReviews: [],
      },
      'https://digisalamat.life/products/asal-tabiei',
    ) as any

    expect(jsonLd.aggregateRating).toBeDefined()
    expect(jsonLd).not.toHaveProperty('review')
  })

  it('does not expose private user information in reviews', () => {
    const jsonLd = buildProductJsonLd(
      productWithReviews,
      'https://digisalamat.life/products/asal-tabiei',
    ) as any

    const reviewString = JSON.stringify(jsonLd.review)
    expect(reviewString).not.toContain('email')
    expect(reviewString).not.toContain('phone')
    expect(reviewString).not.toContain('userId')
  })
})

describe('buildProductStructuredData with reviews', () => {
  it('includes aggregateRating and review in structured data nodes', () => {
    const productWithReviews = {
      ...baseProduct,
      reviewSummary: {
        averageRating: 4.5,
        reviewCount: 4,
        ratingDistribution: [{ rating: 5, count: 4 }],
      },
      approvedReviews: [
        {
          author: 'کاربر یک',
          datePublished: '2026-09-29T10:00:00Z',
          reviewRating: { ratingValue: 5 },
          reviewBody: 'محصول عالی است.',
        },
      ],
    }

    const nodes = buildProductStructuredData(
      productWithReviews,
      'https://digisalamat.life/products/asal-tabiei',
    ) as any[]

    const productNode = nodes.find((n) => n['@type'] === 'Product')
    expect(productNode.aggregateRating).toBeDefined()
    expect(productNode.review).toHaveLength(1)
  })

  it('does not duplicate Product JSON-LD entities', () => {
    const nodes = buildProductStructuredData(
      baseProduct,
      'https://digisalamat.life/products/asal-tabiei',
    ) as any[]

    const productNodes = nodes.filter((n) => n['@type'] === 'Product')
    expect(productNodes).toHaveLength(1)
  })
})
