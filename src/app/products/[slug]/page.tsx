import { notFound } from 'next/navigation'

import { getSession } from '@/features/auth/services/sessionService'
import { ProductService } from '@/features/shop/services/ProductService'

import ProductPageClient from './ProductPageClient'
import { getProductForProductPage, toProductPageData } from './productData'

type Props = {
  params: Promise<{
    slug: string
  }>
}

export type InitialSession = {
  isAuthenticated: boolean
  userId: string | null
} | null

/**
 * Server route wrapper.
 *
 * The interactive product UI stays a Client Component, but the product and
 * its related products are fetched here so the title, description, price and
 * internal links are part of the initial server-rendered HTML.
 */
export default async function ProductPage({ params }: Props) {
  const { slug } = await params

  const product = await getProductForProductPage(slug)

  if (!product) notFound()

  const relatedProducts = await ProductService.fetchRelatedProducts({
    categoryId: product.categoryId,
    excludeProductId: product.id,
  })

  const session = await getSession()

  const initialSession: InitialSession = session
    ? { isAuthenticated: true, userId: session.id }
    : null

  return (
    <ProductPageClient
      key={product.slug}
      slug={product.slug}
      initialProduct={toProductPageData(product)}
      initialRelatedProducts={relatedProducts}
      initialSession={initialSession}
    />
  )
}
