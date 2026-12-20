import { prisma } from '@/lib/prisma'
import { createDomainError, ErrorCode } from '@/lib/errors'
import type {
  ProductReview,
  ProductReviewSummary,
  CreateProductReviewInput,
  UpdateProductReviewInput,
  ProductReviewFilters,
  ProductReviewListResponse,
  ReviewStatus,
} from '../shop.types'

/**
 * Maximum number of reviews returned per page.
 */
const REVIEW_PAGE_LIMIT = 10
const MAX_REVIEW_PAGE_LIMIT = 50

/**
 * Allowed rating values (1-5 stars).
 */
const MIN_RATING = 1
const MAX_RATING = 5

/**
 * Maximum length for review title and comment.
 */
const MAX_TITLE_LENGTH = 100
const MAX_COMMENT_LENGTH = 2000
const MIN_COMMENT_LENGTH = 5
const MIN_AUTHOR_NAME_LENGTH = 2
const MAX_AUTHOR_NAME_LENGTH = 60

/**
 * Sanitize user-submitted text by stripping HTML tags and collapsing whitespace.
 * Prevents XSS when rendering review content.
 */
function sanitizeText(value: string): string {
  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Validate and sanitize the reviewer's display name.
 * Returns null when no name was provided so the account name can be used.
 */
function normalizeAuthorName(value: unknown): string | null {
  if (value === undefined || value === null) return null

  if (typeof value !== 'string') {
    throw createDomainError(ErrorCode.INVALID_INPUT, {
      field: 'authorName',
      message: 'نام نمایشی نامعتبر است',
    })
  }

  const cleaned = sanitizeText(value)
  if (!cleaned) return null

  if (cleaned.length < MIN_AUTHOR_NAME_LENGTH) {
    throw createDomainError(ErrorCode.INVALID_INPUT, {
      field: 'authorName',
      message: 'نام نمایشی باید حداقل ۲ کاراکتر باشد',
    })
  }

  if (cleaned.length > MAX_AUTHOR_NAME_LENGTH) {
    throw createDomainError(ErrorCode.INVALID_INPUT, {
      field: 'authorName',
      message: 'نام نمایشی نمی‌تواند بیش از ۶۰ کاراکتر باشد',
    })
  }

  return cleaned
}

/**
 * Validate a rating value is an integer between 1 and 5.
 */
function validateRating(rating: unknown): number {
  if (typeof rating !== 'number' || !Number.isInteger(rating)) {
    throw createDomainError(ErrorCode.INVALID_INPUT, {
      field: 'rating',
      message: 'امتیاز باید یک عدد صحیح بین ۱ تا ۵ باشد',
    })
  }
  if (rating < MIN_RATING || rating > MAX_RATING) {
    throw createDomainError(ErrorCode.INVALID_INPUT, {
      field: 'rating',
      message: 'امتیاز باید بین ۱ تا ۵ باشد',
    })
  }
  return rating
}

/**
 * Map a Prisma ProductReview row to the public ProductReview type,
 * excluding private user information (email, phone).
 */
function mapReview(row: {
  id: string
  productId: number
  userId: string
  authorName?: string | null
  rating: number
  title: string | null
  comment: string
  status: ReviewStatus
  isVerifiedPurchase: boolean
  createdAt: Date
  updatedAt: Date
  user: {
    id: string
    firstName: string | null
    lastName: string | null
  } | null
}): ProductReview {
  const accountName = [row.user?.firstName, row.user?.lastName]
    .filter(Boolean)
    .join(' ')
    .trim()

  return {
    id: row.id,
    productId: row.productId,
    userId: row.userId,
    // Prefer the name the reviewer entered, then fall back to the account name.
    authorName: row.authorName?.trim() || accountName || null,
    rating: row.rating,
    title: row.title,
    comment: row.comment,
    status: row.status,
    isVerifiedPurchase: row.isVerifiedPurchase,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    user: row.user
      ? {
          id: row.user.id,
          firstName: row.user.firstName,
          lastName: row.user.lastName,
        }
      : null,
  }
}

export class ReviewService {
  /**
   * Get approved reviews for a product with pagination and sorting.
   * Only APPROVED reviews are publicly visible.
   */
  static async getProductReviews(
    productId: number,
    filters: {
      page?: number
      limit?: number
      sortBy?: 'createdAt' | 'rating'
      sortOrder?: 'asc' | 'desc'
    } = {}
  ): Promise<ProductReviewListResponse> {
    const page = Math.max(1, filters.page ?? 1)
    const limit = Math.min(
      MAX_REVIEW_PAGE_LIMIT,
      Math.max(1, filters.limit ?? REVIEW_PAGE_LIMIT)
    )
    const skip = (page - 1) * limit

    const orderBy: Record<string, 'asc' | 'desc'> = {}
    if (filters.sortBy === 'rating') {
      orderBy.rating = filters.sortOrder ?? 'desc'
    } else {
      orderBy.createdAt = filters.sortOrder ?? 'desc'
    }

    const [reviews, total] = await prisma.$transaction([
      prisma.productReview.findMany({
        where: {
          productId,
          status: 'APPROVED',
        },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
        },
        orderBy,
        skip,
        take: limit,
      }),
      prisma.productReview.count({
        where: {
          productId,
          status: 'APPROVED',
        },
      }),
    ])

    return {
      reviews: reviews.map((row) => mapReview(row as any)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    }
  }

  /**
   * Get the rating summary (average rating, count, distribution) for a product.
   * Only APPROVED reviews are included.
   */
  static async getProductReviewSummary(
    productId: number
  ): Promise<ProductReviewSummary> {
    const [aggregate, distribution] = await prisma.$transaction([
      prisma.productReview.aggregate({
        where: {
          productId,
          status: 'APPROVED',
        },
        _avg: { rating: true },
        _count: { rating: true },
      }),
      prisma.productReview.groupBy({
        by: ['rating'],
        where: {
          productId,
          status: 'APPROVED',
        },
        _count: { rating: true },
        orderBy: { rating: 'desc' },
      }),
    ])

    const reviewCount = aggregate._count.rating ?? 0
    const averageRating =
      reviewCount > 0 && aggregate._avg.rating !== null
        ? Math.round(aggregate._avg.rating * 10) / 10
        : 0

    const ratingDistribution = distribution.map((entry) => {
      const count = (entry as { _count: { rating: number } })._count.rating
      const percentage =
        reviewCount > 0 ? Math.round((count / reviewCount) * 100) : 0
      return {
        rating: entry.rating,
        count,
        percentage,
      }
    })

    return {
      averageRating,
      reviewCount,
      ratingDistribution,
    }
  }

  /**
   * Check if the authenticated user already has a review (any status) for a product.
   */
  static async hasUserReviewedProduct(
    userId: string,
    productId: number
  ): Promise<boolean> {
    const count = await prisma.productReview.count({
      where: { userId, productId },
    })
    return count > 0
  }

  /**
   * Get the authenticated user's existing review for a product (any status).
   */
  static async getUserReviewForProduct(
    userId: string,
    productId: number
  ): Promise<ProductReview | null> {
    const review = await prisma.productReview.findUnique({
      where: {
        productId_userId: { productId, userId },
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    if (!review) return null
    return mapReview(review as any)
  }

  /**
   * Create a new product review.
   * - Verifies the product exists.
   * - Enforces one review per user per product (database unique constraint).
   * - Calculates isVerifiedPurchase server-side from order records.
   * - New reviews start as PENDING.
   */
  static async createReview(
    userId: string,
    input: CreateProductReviewInput
  ): Promise<ProductReview> {
    const { productId, authorName, rating, title, comment } = input

    const normalizedAuthorName = normalizeAuthorName(authorName)
    validateRating(rating)

    if (typeof comment !== 'string' || comment.trim().length < MIN_COMMENT_LENGTH) {
      throw createDomainError(ErrorCode.INVALID_INPUT, {
        field: 'comment',
        message: 'نظر باید حداقل ۵ کاراکتر باشد',
      })
    }

    if (title !== undefined && title !== null && title.trim().length > MAX_TITLE_LENGTH) {
      throw createDomainError(ErrorCode.INVALID_INPUT, {
        field: 'title',
        message: 'عنوان نظر نمی‌تواند بیش از ۱۰۰ کاراکتر باشد',
      })
    }

    if (comment.trim().length > MAX_COMMENT_LENGTH) {
      throw createDomainError(ErrorCode.INVALID_INPUT, {
        field: 'comment',
        message: 'نظر نمی‌تواند بیش از ۲۰۰۰ کاراکتر باشد',
      })
    }

    // Verify the product exists and is active.
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, isActive: true },
    })

    if (!product || !product.isActive) {
      throw createDomainError(ErrorCode.INVALID_INPUT, {
        field: 'productId',
        message: 'محصول یافت نشد یا غیرفعال است',
      })
    }

    // Check for existing review (database unique constraint also enforces this).
    const existing = await prisma.productReview.findUnique({
      where: { productId_userId: { productId, userId } },
      select: { id: true, status: true },
    })

    if (existing) {
      throw createDomainError(ErrorCode.INVALID_INPUT, {
        field: 'productId',
        message: 'شما قبلاً برای این محصول نظر ثبت کرده‌اید. می‌توانید نظر خود را ویرایش کنید.',
      })
    }

    // Calculate verified purchase server-side from delivered orders.
    const hasDeliveredOrder = await prisma.orderItem.findFirst({
      where: {
        productId,
        order: {
          userId,
          status: 'DELIVERED',
        },
      },
      select: { id: true },
    })

    const isVerifiedPurchase = Boolean(hasDeliveredOrder)

    const review = await prisma.productReview.create({
      data: {
        productId,
        userId,
        authorName: normalizedAuthorName,
        rating,
        title: title?.trim() || null,
        comment: sanitizeText(comment),
        status: 'PENDING',
        isVerifiedPurchase,
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    return mapReview(review as any)
  }

  /**
   * Update the authenticated user's own review.
   * - Only the review owner can update.
   * - If an approved review is edited, it returns to PENDING for re-moderation.
   * - Verified purchase status is never changed by the client.
   */
  static async updateReview(
    reviewId: string,
    userId: string,
    input: UpdateProductReviewInput
  ): Promise<ProductReview> {
    const existing = await prisma.productReview.findUnique({
      where: { id: reviewId },
      select: {
        id: true,
        userId: true,
        status: true,
        productId: true,
      },
    })

    if (!existing) {
      throw createDomainError(ErrorCode.INVALID_INPUT, {
        field: 'reviewId',
        message: 'نظر یافت نشد',
      })
    }

    if (existing.userId !== userId) {
      throw createDomainError(ErrorCode.UNAUTHORIZED, {
        message: 'شما نمی‌توانید نظر کاربر دیگری را ویرایش کنید',
      })
    }

    if (input.rating !== undefined) {
      validateRating(input.rating)
    }

    const normalizedAuthorName =
      input.authorName !== undefined
        ? normalizeAuthorName(input.authorName)
        : undefined

    if (input.title !== undefined && input.title !== null && input.title.trim().length > MAX_TITLE_LENGTH) {
      throw createDomainError(ErrorCode.INVALID_INPUT, {
        field: 'title',
        message: 'عنوان نظر نمی‌تواند بیش از ۱۰۰ کاراکتر باشد',
      })
    }

    if (input.comment !== undefined) {
      if (typeof input.comment !== 'string' || input.comment.trim().length < MIN_COMMENT_LENGTH) {
        throw createDomainError(ErrorCode.INVALID_INPUT, {
          field: 'comment',
          message: 'نظر باید حداقل ۵ کاراکتر باشد',
        })
      }
      if (input.comment.trim().length > MAX_COMMENT_LENGTH) {
        throw createDomainError(ErrorCode.INVALID_INPUT, {
          field: 'comment',
          message: 'نظر نمی‌تواند بیش از ۲۰۰۰ کاراکتر باشد',
        })
      }
    }

    // When an approved review is edited, return it to PENDING for re-moderation.
    let nextStatus: ReviewStatus = existing.status
    if (
      existing.status === 'APPROVED' &&
      (input.rating !== undefined ||
        input.title !== undefined ||
        input.comment !== undefined ||
        input.authorName !== undefined)
    ) {
      nextStatus = 'PENDING'
    }

    const review = await prisma.productReview.update({
      where: { id: reviewId },
      data: {
        ...(normalizedAuthorName !== undefined ? { authorName: normalizedAuthorName } : {}),
        ...(input.rating !== undefined ? { rating: input.rating } : {}),
        ...(input.title !== undefined ? { title: input.title?.trim() || null } : {}),
        ...(input.comment !== undefined ? { comment: sanitizeText(input.comment) } : {}),
        ...(nextStatus !== existing.status ? { status: nextStatus } : {}),
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    return mapReview(review as any)
  }

  /**
   * Delete the authenticated user's own review.
   * - Only the review owner can delete.
   */
  static async deleteReview(reviewId: string, userId: string): Promise<void> {
    const existing = await prisma.productReview.findUnique({
      where: { id: reviewId },
      select: { id: true, userId: true },
    })

    if (!existing) {
      throw createDomainError(ErrorCode.INVALID_INPUT, {
        field: 'reviewId',
        message: 'نظر یافت نشد',
      })
    }

    if (existing.userId !== userId) {
      throw createDomainError(ErrorCode.UNAUTHORIZED, {
        message: 'شما نمی‌توانید نظر کاربر دیگری را حذف کنید',
      })
    }

    await prisma.productReview.delete({
      where: { id: reviewId },
    })
  }

  /**
   * Admin: Get all reviews with filtering, search, and pagination.
   */
  static async getAllReviews(
    filters: ProductReviewFilters
  ): Promise<ProductReviewListResponse> {
    const page = Math.max(1, filters.page ?? 1)
    const limit = Math.min(
      MAX_REVIEW_PAGE_LIMIT,
      Math.max(1, filters.limit ?? REVIEW_PAGE_LIMIT)
    )
    const skip = (page - 1) * limit

    const where: Record<string, unknown> = {}

    if (filters.productId !== undefined) {
      where.productId = filters.productId
    }
    if (filters.userId !== undefined) {
      where.userId = filters.userId
    }
    if (filters.rating !== undefined) {
      where.rating = filters.rating
    }
    // Missing/empty status must not reach Prisma: an empty enum value is invalid.
    const status = filters.status as ReviewStatus | '' | null | undefined
    if (status) {
      where.status = status
    }
    if (filters.search !== undefined && filters.search.trim()) {
      const term = filters.search.trim()
      where.OR = [
        { comment: { contains: term, mode: 'insensitive' } },
        { authorName: { contains: term, mode: 'insensitive' } },
      ]
    }

    const orderBy: Record<string, 'asc' | 'desc'> = {}
    if (filters.sortBy === 'rating') {
      orderBy.rating = filters.sortOrder ?? 'desc'
    } else {
      orderBy.createdAt = filters.sortOrder ?? 'desc'
    }

    const [reviews, total] = await prisma.$transaction([
      prisma.productReview.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
          product: {
            select: {
              id: true,
              title: true,
              slug: true,
            },
          },
        },
        orderBy,
        skip,
        take: limit,
      }),
      prisma.productReview.count({ where }),
    ])

    return {
      reviews: reviews.map((row) => mapReview(row as any)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    }
  }

  /**
   * Admin: Approve or reject a review.
   */
  static async moderateReview(
    reviewId: string,
    status: 'APPROVED' | 'REJECTED'
  ): Promise<ProductReview> {
    const existing = await prisma.productReview.findUnique({
      where: { id: reviewId },
      select: { id: true, status: true, productId: true },
    })

    if (!existing) {
      throw createDomainError(ErrorCode.INVALID_INPUT, {
        field: 'reviewId',
        message: 'نظر یافت نشد',
      })
    }

    const review = await prisma.productReview.update({
      where: { id: reviewId },
      data: { status },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    return mapReview(review as any)
  }

  /**
   * Admin: Delete a review (moderation).
   */
  static async deleteReviewAdmin(reviewId: string): Promise<void> {
    const existing = await prisma.productReview.findUnique({
      where: { id: reviewId },
      select: { id: true },
    })

    if (!existing) {
      throw createDomainError(ErrorCode.INVALID_INPUT, {
        field: 'reviewId',
        message: 'نظر یافت نشد',
      })
    }

    await prisma.productReview.delete({
      where: { id: reviewId },
    })
  }
}
