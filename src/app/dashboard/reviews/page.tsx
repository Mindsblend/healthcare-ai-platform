'use client'

import { useCallback, useEffect, useState } from 'react'

import { formatPersianDate, toWesternNumerals } from '@/lib/persian-date'

const PAGE_LIMIT = 10
const FETCH_DEBOUNCE_MS = 300

interface AdminReview {
  id: string
  productId: number
  userId: string
  authorName: string | null
  rating: number
  title: string | null
  comment: string
  status: string
  isVerifiedPurchase: boolean
  createdAt: string | Date
  updatedAt: string | Date
  user: {
    id: string
    firstName: string | null
    lastName: string | null
  } | null
  product: {
    id: number
    title: string
    slug: string
  } | null
}

interface ReviewFilters {
  productId?: number
  userId?: string
  rating?: number
  status?: string
  search?: string
}

function parsePositiveInt(value: string): number | undefined {
  const normalized = toWesternNumerals(value).trim()
  if (!normalized) return undefined
  const parsed = Number.parseInt(normalized, 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined
}

async function readErrorMessage(response: Response): Promise<string | null> {
  try {
    const data = await response.json()
    return typeof data?.error?.message === 'string' ? data.error.message : null
  } catch {
    return null
  }
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<AdminReview[]>([])
  const [filters, setFilters] = useState<ReviewFilters>({})
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [retryKey, setRetryKey] = useState(0)

  const hasActiveFilters = Boolean(
    filters.productId !== undefined ||
      filters.userId ||
      filters.rating !== undefined ||
      filters.status ||
      filters.search
  )

  const updateFilter = useCallback(
    <K extends keyof ReviewFilters>(key: K, value: ReviewFilters[K]) => {
      setFilters((prev) => ({ ...prev, [key]: value }))
      setPage(1)
    },
    []
  )

  const clearFilters = useCallback(() => {
    setFilters({})
    setPage(1)
  }, [])

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()

    const timer = setTimeout(async () => {
      setLoading(true)
      setError(null)

      try {
        const params = new URLSearchParams()
        if (filters.productId !== undefined) {
          params.set('productId', String(filters.productId))
        }
        if (filters.userId) params.set('userId', filters.userId)
        if (filters.rating !== undefined) {
          params.set('rating', String(filters.rating))
        }
        if (filters.status) params.set('status', filters.status)
        if (filters.search) params.set('search', filters.search)
        params.set('page', String(page))
        params.set('limit', String(PAGE_LIMIT))
        params.set('sortBy', 'createdAt')
        params.set('sortOrder', 'desc')

        const response = await fetch(`/api/admin/reviews?${params.toString()}`, {
          credentials: 'include',
          signal: controller.signal,
        })

        if (cancelled) return

        if (!response.ok) {
          const serverMessage = await readErrorMessage(response)
          const message =
            response.status === 403
              ? 'شما دسترسی مدیریت این بخش را ندارید.'
              : serverMessage ||
                'بارگذاری نظرات با خطا مواجه شد. لطفاً دوباره تلاش کنید.'
          setError(message)
          setReviews([])
          return
        }

        const data = await response.json()
        if (cancelled) return

        setReviews(Array.isArray(data?.reviews) ? data.reviews : [])
        setPagination({
          total: Number(data?.pagination?.total ?? 0),
          totalPages: Number(data?.pagination?.totalPages ?? 0),
        })
      } catch (err: any) {
        if (cancelled || err?.name === 'AbortError') return
        setError('بارگذاری نظرات با خطا مواجه شد. لطفاً دوباره تلاش کنید.')
        setReviews([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }, FETCH_DEBOUNCE_MS)

    return () => {
      cancelled = true
      clearTimeout(timer)
      controller.abort()
    }
  }, [filters, page, retryKey])

  const handleRetry = useCallback(() => {
    setError(null)
    setLoading(true)
    setRetryKey((key) => key + 1)
  }, [])

  const handleStatusChange = useCallback(
    async (reviewId: string, status: 'APPROVED' | 'REJECTED') => {
      setActionLoading(reviewId)
      setError(null)

      try {
        const response = await fetch(`/api/admin/reviews/${reviewId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ status }),
        })

        if (!response.ok) {
          const message = await readErrorMessage(response)
          throw new Error(
            message || 'تغییر وضعیت نظر با خطا مواجه شد. لطفاً دوباره تلاش کنید.'
          )
        }

        if (filters.status && filters.status !== status) {
          // The updated review no longer matches the active status filter.
          setReviews((prev) => prev.filter((r) => r.id !== reviewId))
          setPagination((prev) => ({
            ...prev,
            total: Math.max(0, prev.total - 1),
          }))
        } else {
          setReviews((prev) =>
            prev.map((r) => (r.id === reviewId ? { ...r, status } : r))
          )
        }
      } catch (err: any) {
        setError(
          err?.message ||
            'تغییر وضعیت نظر با خطا مواجه شد. لطفاً دوباره تلاش کنید.'
        )
      } finally {
        setActionLoading(null)
      }
    },
    [filters.status]
  )

  const handleDelete = useCallback(async (reviewId: string) => {
    if (!confirm('آیا از حذف این نظر اطمینان دارید؟')) return

    setActionLoading(reviewId)
    setError(null)

    try {
      const response = await fetch(`/api/admin/reviews/${reviewId}`, {
        method: 'DELETE',
        credentials: 'include',
      })

      if (!response.ok) {
        const message = await readErrorMessage(response)
        throw new Error(message || 'حذف نظر با خطا مواجه شد. لطفاً دوباره تلاش کنید.')
      }

      setReviews((prev) => prev.filter((r) => r.id !== reviewId))
      setPagination((prev) => ({
        ...prev,
        total: Math.max(0, prev.total - 1),
      }))
    } catch (err: any) {
      setError(
        err?.message || 'حذف نظر با خطا مواجه شد. لطفاً دوباره تلاش کنید.'
      )
    } finally {
      setActionLoading(null)
    }
  }, [])

  const getDisplayName = (review: AdminReview): string => {
    if (review.authorName?.trim()) return review.authorName.trim()
    if (!review.user) return 'کاربر ناشناس'
    const { firstName, lastName } = review.user
    if (firstName && lastName) return `${firstName} ${lastName}`
    return firstName || lastName || 'کاربر ناشناس'
  }

  const statusBadge = (status: string) => {
    const variants: Record<string, string> = {
      PENDING: 'bg-warning-50 text-warning-600 border border-warning-100',
      APPROVED: 'bg-success-50 text-success-600 border border-success-100',
      REJECTED: 'bg-error-50 text-error-600 border border-error-100',
    }
    const labels: Record<string, string> = {
      PENDING: 'در انتظار بررسی',
      APPROVED: 'تایید شده',
      REJECTED: 'رد شده',
    }
    return (
      <span
        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${variants[status] || variants.PENDING}`}
      >
        {labels[status] || status}
      </span>
    )
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-aria text-color-title-on-light text-xl font-extrabold sm:text-2xl">
            مدیریت نظرات محصولات
          </h1>
          <p className="mt-1 font-ray text-color-body-on-light text-sm text-gray-500">
            بررسی، تایید و حذف نظرات کاربران
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-6 bg-white rounded-xl border border-gray-100 p-4 sm:p-6 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
          <div>
            <label
              htmlFor="filter-product-id"
              className="block text-xs font-medium text-gray-500 mb-1"
            >
              محصول
            </label>
            <input
              id="filter-product-id"
              type="text"
              inputMode="numeric"
              value={filters.productId ?? ''}
              placeholder="شناسه محصول"
              className="w-full rounded-lg border border-gray-300 p-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              onChange={(e) =>
                updateFilter('productId', parsePositiveInt(e.target.value))
              }
            />
          </div>
          <div>
            <label
              htmlFor="filter-user-id"
              className="block text-xs font-medium text-gray-500 mb-1"
            >
              کاربر
            </label>
            <input
              id="filter-user-id"
              type="text"
              value={filters.userId ?? ''}
              placeholder="شناسه کاربر"
              className="w-full rounded-lg border border-gray-300 p-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              onChange={(e) =>
                updateFilter('userId', e.target.value.trim() || undefined)
              }
            />
          </div>
          <div>
            <label
              htmlFor="filter-rating"
              className="block text-xs font-medium text-gray-500 mb-1"
            >
              امتیاز
            </label>
            <select
              id="filter-rating"
              value={filters.rating ?? ''}
              className="w-full rounded-lg border border-gray-300 p-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              onChange={(e) =>
                updateFilter(
                  'rating',
                  e.target.value ? Number(e.target.value) : undefined
                )
              }
            >
              <option value="">همه امتیازها</option>
              {[5, 4, 3, 2, 1].map((rating) => (
                <option key={rating} value={rating}>
                  {rating} ستاره
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="filter-status"
              className="block text-xs font-medium text-gray-500 mb-1"
            >
              وضعیت
            </label>
            <select
              id="filter-status"
              value={filters.status || ''}
              className="w-full rounded-lg border border-gray-300 p-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              onChange={(e) =>
                updateFilter('status', e.target.value || undefined)
              }
            >
              <option value="">همه وضعیت‌ها</option>
              <option value="PENDING">در انتظار بررسی</option>
              <option value="APPROVED">تایید شده</option>
              <option value="REJECTED">رد شده</option>
            </select>
          </div>
          <div>
            <label
              htmlFor="filter-search"
              className="block text-xs font-medium text-gray-500 mb-1"
            >
              جستجو در متن نظر
            </label>
            <input
              id="filter-search"
              type="text"
              value={filters.search ?? ''}
              placeholder="متن نظر یا نام کاربر..."
              className="w-full rounded-lg border border-gray-300 p-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              dir="rtl"
              onChange={(e) =>
                updateFilter('search', e.target.value.trim() || undefined)
              }
            />
          </div>
        </div>

        {hasActiveFilters && (
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50"
            >
              پاک کردن فیلترها
            </button>
          </div>
        )}
      </div>

      {error && (
        <div
          className="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-error-500 bg-error-50 p-4 text-sm text-error-600"
          role="alert"
        >
          <span className="font-medium">{error}</span>
          <button
            type="button"
            onClick={handleRetry}
            className="self-start sm:self-auto rounded-lg border border-error-500 bg-white px-3 py-1.5 text-xs font-medium text-error-600 hover:bg-error-100"
          >
            تلاش دوباره
          </button>
        </div>
      )}

      {/* Reviews Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="px-4 py-3 font-medium text-gray-600">#</th>
              <th className="px-4 py-3 font-medium text-gray-600">محصول</th>
              <th className="px-4 py-3 font-medium text-gray-600">کاربر</th>
              <th className="px-4 py-3 font-medium text-gray-600">امتیاز</th>
              <th className="px-4 py-3 font-medium text-gray-600">عنوان</th>
              <th className="px-4 py-3 font-medium text-gray-600">نظر</th>
              <th className="px-4 py-3 font-medium text-gray-600">وضعیت</th>
              <th className="px-4 py-3 font-medium text-gray-600">تاریخ</th>
              <th className="px-4 py-3 font-medium text-gray-600">عملیات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading && reviews.length === 0 ? (
              <tr>
                <td colSpan={9} className="p-8 text-center">
                  <span className="text-sm text-gray-500">
                    در حال بارگذاری...
                  </span>
                </td>
              </tr>
            ) : reviews.length === 0 ? (
              <tr>
                <td colSpan={9} className="p-8 text-center">
                  <span className="text-sm text-gray-500">
                    نظری یافت نشد.
                  </span>
                </td>
              </tr>
            ) : (
              reviews.map((review, index) => (
                <tr key={review.id}>
                  <td className="px-4 py-3 text-gray-600">
                    {(page - 1) * PAGE_LIMIT + index + 1}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-800">
                      {review.product?.title ?? 'محصول حذف‌شده'}
                    </div>
                    <div className="text-xs text-gray-500">
                      #{review.product?.id ?? review.productId}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-800">
                      {getDisplayName(review)}
                    </div>
                    <div className="text-xs text-gray-500">
                      #{review.userId}
                    </div>
                  </td>
                  <td className="px-4 py-3" dir="ltr">
                    <div className="flex items-center gap-1">
                      {[5, 4, 3, 2, 1].map((star) => (
                        <span
                          key={star}
                          className="text-xs"
                          style={{
                            color:
                              review.rating >= star ? '#F59E0B' : '#E5E7EB',
                          }}
                        >
                          ★
                        </span>
                      ))}
                    </div>
                    <span className="text-xs text-gray-500 ml-1">
                      {review.rating}/۵
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-800 dir-rtl">
                    {review.title || '-'}
                  </td>
                  <td className="px-4 py-3 text-gray-700 dir-rtl max-w-[240px]">
                    <p className="line-clamp-2 whitespace-pre-line">
                      {review.comment}
                    </p>
                  </td>
                  <td className="px-4 py-3">{statusBadge(review.status)}</td>
                  <td className="px-4 py-3 text-gray-500 text-xs dir-rtl whitespace-nowrap">
                    {formatPersianDate(review.createdAt)}
                  </td>
                  <td className="px-4 py-3" dir="rtl">
                    <div className="flex flex-wrap gap-2">
                      {review.status !== 'APPROVED' && (
                        <button
                          type="button"
                          onClick={() =>
                            handleStatusChange(review.id, 'APPROVED')
                          }
                          disabled={actionLoading === review.id}
                          className="px-2.5 py-1 rounded text-xs font-medium text-success-600 bg-success-50 hover:bg-success-100 disabled:opacity-50"
                        >
                          {actionLoading === review.id
                            ? 'در حال انجام...'
                            : 'تایید'}
                        </button>
                      )}
                      {review.status !== 'REJECTED' && (
                        <button
                          type="button"
                          onClick={() =>
                            handleStatusChange(review.id, 'REJECTED')
                          }
                          disabled={actionLoading === review.id}
                          className="px-2.5 py-1 rounded text-xs font-medium text-error-600 bg-error-50 hover:bg-error-100 disabled:opacity-50"
                        >
                          {actionLoading === review.id
                            ? 'در حال انجام...'
                            : 'رد'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDelete(review.id)}
                        disabled={actionLoading === review.id}
                        className="px-2.5 py-1 rounded text-xs font-medium text-gray-600 bg-gray-50 hover:bg-gray-100 disabled:opacity-50"
                      >
                        حذف
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {pagination.totalPages > 1 && (
          <div className="px-4 py-4 flex items-center justify-between border-t border-gray-100">
            <div className="text-xs text-gray-500">
              صفحه {page} از {pagination.totalPages} ({pagination.total} نظر)
            </div>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                disabled={page === 1 || loading}
                className="px-3 py-1.5 rounded border border-gray-300 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                قبلی
              </button>
              <button
                type="button"
                onClick={() =>
                  setPage((prev) => Math.min(pagination.totalPages, prev + 1))
                }
                disabled={page >= pagination.totalPages || loading}
                className="px-3 py-1.5 rounded border border-gray-300 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                بعدی
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
