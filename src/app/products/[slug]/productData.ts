import { cache } from 'react'

import { normalizeProductTitle } from '@/features/shop/productDisplay'
import { ProductService } from '@/features/shop/services/ProductService'
import type {
  GetProductBySlugResponse,
  ProductDetailWithTags,
} from '@/features/shop/shop.types'

/**
 * Request-scoped cache shared by `generateMetadata`, the route layout and the
 * route page. A single product request therefore results in one database
 * lookup instead of three.
 */
export const getProductForProductPage = cache(async (slug: string) => {
  return ProductService.fetchProductBySlug({ slug })
})

/** Maps the Prisma result to the public product-by-slug response shape. */
export function toProductPageData(
  product: ProductDetailWithTags,
): GetProductBySlugResponse {
  return {
    id: product.id,
    title: normalizeProductTitle(product.title),
    price: product.price,
    discount: product.discount ?? null,
    discountedPrice: product.discountedPrice ?? null,
    slug: product.slug,
    solution: product.solution,
    image: product.image,
    description: product.description,
    categoryId: product.categoryId,
    category: product.category,
    feedCategoryId: product.feedCategoryId,
    icons: product.icons,
    gains: product.gains,
    faqs: product.faqs,
    tagIds: (product.productTags ?? []).map((tag) => tag.tagId),
  }
}
