import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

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

  return (
    <>
      <JsonLd data={buildProductStructuredData(product, productUrl)} />

      <ProductBreadcrumbs title={product.title} category={product.category} />

      {children}
    </>
  )
}
