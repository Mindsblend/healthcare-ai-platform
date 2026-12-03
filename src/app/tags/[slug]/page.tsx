import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'
import { prisma } from '@/lib/prisma'
import { TagService } from '@/features/shop/services/TagService'
import TagContent from './TagContent'

const FETCH_LIMIT = 100

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params

  const tag = await prisma.tag.findUnique({
    where: { slug, isActive: true },
    select: { name: true, description: true },
  })

  if (!tag) {
    return { title: 'برچسب یافت نشد | دیجی سلامت' }
  }

  return pageMetadata({
    title: tag.name,
    description: tag.description,
    path: `/tags/${slug}`,
  })
}

// همه‌ی محصولات تگ، به ترتیب پرفروش‌ترین
async function fetchAllTagProducts(slug: string) {
  const query = { slug, limit: FETCH_LIMIT, sort: 'best-selling' as const }
  const first = await TagService.fetchTagBySlug({ ...query, page: 1 })
  if (!first) return null

  const rest = await Promise.all(
    Array.from(
      { length: Math.max(0, first.pagination.totalPages - 1) },
      (_, i) => TagService.fetchTagBySlug({ ...query, page: i + 2 }),
    ),
  )

  return {
    tag: first.tag,
    products: [first, ...rest].flatMap((r) => r?.products ?? []),
  }
}

export default async function TagPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug: rawSlug } = await params
  const slug = String(rawSlug).trim()

  const result = await fetchAllTagProducts(slug)

  if (!result) {
    notFound()
  }

  const { tag, products } = result

  const quickPickSources = products.map((product) => {
    return {
      id: String(product.id),
      slug: product.slug,
      title: product.title,
      image: product.image,
      description: product.solution,
    }
  })

  return (
    <main>
      <TagContent
        key={tag.slug}
        tagName={tag.name}
        tagSlug={tag.slug}
        products={quickPickSources}
      />
    </main>
  )
}
