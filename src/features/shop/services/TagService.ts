import { prisma } from '@/lib/prisma'
import {
  ProductSummary,
  TagProductsResponse,
  TagSummary,
  FetchTagBySlugInput,
} from '../shop.types'

const DEFAULT_LIMIT = 12
const MAX_LIMIT = 100

const productSummarySelect = {
  id: true,
  title: true,
  price: true,
  discount: true,
  discountedPrice: true,
  solution: true,
  slug: true,
  image: true,
  categoryId: true,
  category: {
    select: {
      name: true,
      iconPath: true,
    },
  },
}

const tagSummarySelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  icon: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
}

export type SortOption = 'best-selling' | 'cheapest' | 'highest-discount'

export class TagService {
  /**
   * Returns all active tags (used by the categories card and tag listings).
   * Selects only the fields needed to render tag links.
   */
  static async fetchActiveTags(): Promise<TagSummary[]> {
    return prisma.tag.findMany({
      where: { isActive: true },
      select: tagSummarySelect,
      orderBy: { name: 'asc' },
    })
  }

  /**
   * Returns a single active tag by its slug together with its products,
   * paginated and sorted at the database level.
   */
  static async fetchTagBySlug(
    input: FetchTagBySlugInput,
  ): Promise<TagProductsResponse | null> {
    const {
      slug,
      page = 1,
      limit = DEFAULT_LIMIT,
      sort = 'best-selling',
    } = input

    const take = Math.min(
      Math.max(Number(limit) || DEFAULT_LIMIT, 1),
      MAX_LIMIT,
    )
    const skip = (Math.max(Number(page) || 1, 1) - 1) * take

    // Resolve the tag first so invalid/inactive slugs short-circuit before
    // any product query is issued.
    const tag = await prisma.tag.findUnique({
      where: { slug, isActive: true },
      select: tagSummarySelect,
    })

    if (!tag) return null

    // Database-level sorting. "Best selling" falls back to newest arrivals
    // since there is no dedicated sales counter column.
    let orderBy: Record<string, 'asc' | 'desc'>[] = [{ createdAt: 'desc' }]
    if (sort === 'cheapest') {
      orderBy = [{ price: 'asc' }]
    } else if (sort === 'highest-discount') {
      orderBy = [{ discount: 'desc' }, { price: 'asc' }]
    }

    const where = {
      isActive: true,
      productTags: { some: { tagId: tag.id } },
    }

    const [products, total] = await prisma.$transaction([
      prisma.product.findMany({
        where,
        orderBy,
        skip,
        take,
        select: productSummarySelect,
      }),
      prisma.product.count({ where }),
    ])

    return {
      tag,
      products: products as ProductSummary[],
      pagination: {
        page: Number(page) || 1,
        limit: take,
        total,
        totalPages: Math.ceil(total / take),
      },
    }
  }
}
