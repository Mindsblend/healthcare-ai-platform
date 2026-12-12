import type { MetadataRoute } from 'next'

import { prisma } from '@/lib/prisma'
import { productCanonicalUrl } from '@/lib/product-seo'
import { absoluteUrl, siteUrl } from '@/lib/seo'

/**
 * Regenerate the sitemap at most once per hour so new products,
 * collections and articles show up without a redeploy.
 */
export const revalidate = 3600

type SitemapEntry = MetadataRoute.Sitemap[number]

type StaticPage = {
  path: string
  priority: number
  changeFrequency: NonNullable<SitemapEntry['changeFrequency']>
}

const STATIC_PAGES: StaticPage[] = [
  { path: '/', priority: 1, changeFrequency: 'daily' },
  { path: '/products', priority: 0.9, changeFrequency: 'daily' },
  { path: '/blogs', priority: 0.9, changeFrequency: 'daily' },
  { path: '/collections', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/ai', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/legal/privacy-policy', priority: 0.3, changeFrequency: 'yearly' },
  { path: '/legal/return-policy', priority: 0.3, changeFrequency: 'yearly' },
  {
    path: '/legal/medical-disclaimer',
    priority: 0.3,
    changeFrequency: 'yearly',
  },
  { path: '/legal/ai-transparency', priority: 0.3, changeFrequency: 'yearly' },
  { path: '/legal/platform-rules', priority: 0.3, changeFrequency: 'yearly' },
]

function buildStaticEntries(): MetadataRoute.Sitemap {
  return STATIC_PAGES.map((page) => ({
    url: `${siteUrl}${page.path === '/' ? '/' : page.path}`,
    changeFrequency: page.changeFrequency,
    priority: page.priority,
  }))
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, blogs, collections] = await Promise.allSettled([
    prisma.product.findMany({
      where: {
        isActive: true,
        slug: { not: '' },
      },
      select: {
        slug: true,
        image: true,
        updatedAt: true,
      },
      orderBy: { updatedAt: 'desc' },
    }),

    prisma.blog.findMany({
      where: {
        slug: { not: '' },
      },
      select: {
        slug: true,
        image: true,
        updatedAt: true,
      },
      orderBy: { updatedAt: 'desc' },
    }),

    prisma.collection.findMany({
      where: {
        isActive: true,
        slug: { not: '' },
      },
      select: {
        slug: true,
        image: true,
        updatedAt: true,
      },
      orderBy: { updatedAt: 'desc' },
    }),
  ])

  // The storefront shouldn't lose its whole sitemap because of a transient
  // database/connection error during build or revalidation.
  if (products.status === 'rejected') {
    console.error('[sitemap] Failed to load products:', products.reason)
  }

  if (blogs.status === 'rejected') {
    console.error('[sitemap] Failed to load blogs:', blogs.reason)
  }

  if (collections.status === 'rejected') {
    console.error('[sitemap] Failed to load collections:', collections.reason)
  }

  const productPages: MetadataRoute.Sitemap =
    products.status === 'fulfilled'
      ? products.value.map((product) => ({
          url: productCanonicalUrl(product.slug),
          lastModified: product.updatedAt,
          changeFrequency: 'weekly',
          priority: 0.8,
          images: product.image?.trim()
            ? [absoluteUrl(product.image)]
            : undefined,
        }))
      : []

  const blogPages: MetadataRoute.Sitemap =
    blogs.status === 'fulfilled'
      ? blogs.value.map((blog) => ({
          url: `${siteUrl}/blogs/${encodeURIComponent(blog.slug)}`,
          lastModified: blog.updatedAt,
          changeFrequency: 'monthly',
          priority: 0.7,
          images: blog.image?.trim() ? [absoluteUrl(blog.image)] : undefined,
        }))
      : []

  const collectionPages: MetadataRoute.Sitemap =
    collections.status === 'fulfilled'
      ? collections.value.map((collection) => ({
          url: `${siteUrl}/collections/${encodeURIComponent(collection.slug)}`,
          lastModified: collection.updatedAt,
          changeFrequency: 'weekly',
          priority: 0.7,
          images: collection.image?.trim()
            ? [absoluteUrl(collection.image)]
            : undefined,
        }))
      : []

  return [
    ...buildStaticEntries(),
    ...productPages,
    ...blogPages,
    ...collectionPages,
  ]
}
