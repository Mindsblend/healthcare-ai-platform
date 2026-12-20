'use client'

import { useEffect, useState } from 'react'

import { formatPersianDate } from '@/lib/persian-date'

import { Icon, ReviewDialog, Stars } from './ReviewUI'
import s from './ProductReviews.module.css'

export interface ReviewItem {
  id: string
  userId: string
  authorName?: string | null
  rating: number
  title: string | null
  comment: string
  status: string
  isVerifiedPurchase: boolean
  createdAt: string | Date
  updatedAt?: string | Date
  user: {
    id: string
    firstName: string | null
    lastName: string | null
  } | null
}

interface ProductReviewListProps {
  productSlug: string
  currentUserId: string | null
  onEdit?: (review: ReviewItem) => void
  refreshKey?: number
  onDeleted?: (id: string) => void
  onOwnReviewFound?: (review: ReviewItem) => void
  hideSort?: boolean
  hasOwnReview?: boolean
}

const SORT_OPTIONS = [
  { key: 'createdAt-desc', value: 'createdAt', label: 'جدیدترین', order: 'desc' },
  { key: 'createdAt-asc', value: 'createdAt', label: 'قدیمی‌ترین', order: 'asc' },
  { key: 'rating-desc', value: 'rating', label: 'بالاترین امتیاز', order: 'desc' },
  { key: 'rating-asc', value: 'rating', label: 'پایین‌ترین امتیاز', order: 'asc' },
] as const

type Sort = (typeof SORT_OPTIONS)[number]

function displayName(review: ReviewItem) {
  return (
    review.authorName?.trim() ||
    [review.user?.firstName, review.user?.lastName].filter(Boolean).join(' ').trim() ||
    'کاربر ناشناس'
  )
}

function DeleteDialog({
  id,
  onClose,
  onDeleted,
}: {
  id: string
  onClose: () => void
  onDeleted: (id: string) => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)

  async function remove() {
    if (busy) return
    setBusy(true)
    setError(false)
    try {
      const response = await fetch('/api/shop/reviews/' + encodeURIComponent(id), {
        method: 'DELETE',
        credentials: 'include',
      })
      if (!response.ok) throw new Error()
      onDeleted(id)
    } catch {
      setError(true)
      setBusy(false)
    }
  }

  return (
    <ReviewDialog title="حذف نظر" busy={busy} onClose={onClose}>
      <p className={s.deleteText}>نظر شما برای همیشه حذف می‌شود. از حذف آن مطمئنید؟</p>
      {error && (
        <p role="alert" className={s.error}>
          نظر حذف نشد. دوباره تلاش کنید.
        </p>
      )}
      <div className={s.actions}>
        <button type="button" className={s.secondary} disabled={busy} onClick={onClose}>
          انصراف
        </button>
        <button type="button" className={s.danger} disabled={busy} onClick={remove}>
          {busy ? 'در حال حذف…' : 'حذف نظر'}
        </button>
      </div>
    </ReviewDialog>
  )
}

function ReviewCard({
  item,
  own,
  onEdit,
  onRemove,
}: {
  item: ReviewItem
  own: boolean
  onEdit?: (review: ReviewItem) => void
  onRemove: () => void
}) {
  const name = displayName(item)
  return (
    <article className={s.card} aria-label={'نظر ' + name}>
      <header className={s.reviewHeader}>
        <span className={'font-aria ' + s.avatar} aria-hidden="true">
          {name === 'کاربر ناشناس' ? <Icon name="profile" /> : Array.from(name)[0]}
        </span>
        <div className={s.identity}>
          <div className={s.nameRow}>
            <strong className="font-aria">
              <bdi>{name}</bdi>
            </strong>
            {item.isVerifiedPurchase && (
              <span className={s.verified}>
                <Icon name="bag" size={14} />
                خریدار تأییدشده
              </span>
            )}
          </div>
          <span className={s.date}>{formatPersianDate(item.createdAt)}</span>
        </div>
        <Stars rating={item.rating} />
      </header>
      <div className={s.reviewText}>
        {item.title && (
          <h3 className="font-aria">
            <bdi>{item.title}</bdi>
          </h3>
        )}
        <p>{item.comment}</p>
      </div>
      {own && (
        <footer className={s.ownActions}>
          {onEdit && (
            <button type="button" onClick={() => onEdit(item)}>
              <Icon name="write" size={16} />
              ویرایش
            </button>
          )}
          <button type="button" className={s.deleteAction} onClick={onRemove}>
            <Icon name="trash" size={16} />
            حذف
          </button>
        </footer>
      )}
    </article>
  )
}

// Each combination of product, sort and refresh starts with an independent first page.
function ReviewPages({
  productSlug,
  currentUserId,
  sort,
  onEdit,
  onDeleted,
  onOwnReviewFound,
  hasOwnReview,
}: ProductReviewListProps & { sort: Sort }) {
  const [reviews, setReviews] = useState<ReviewItem[]>([])
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [retry, setRetry] = useState(0)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    async function load() {
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: '10',
          sortBy: sort.value,
          sortOrder: sort.order,
        })
        const response = await fetch(
          '/api/shop/products/' + encodeURIComponent(productSlug) + '/reviews?' + params,
          { credentials: 'include', signal }
        )
        if (!response.ok) throw new Error()
        const data = await response.json()
        if (!Array.isArray(data?.reviews)) throw new Error()
        if (signal.aborted) return
        const batch: ReviewItem[] = data.reviews
        setReviews((previous) => {
          if (page === 1) return batch
          const joined = new Map(previous.map((review) => [review.id, review]))
          for (const review of batch) joined.set(review.id, review)
          return Array.from(joined.values())
        })
        setHasMore(page < Number(data.pagination?.totalPages ?? 0))
      } catch {
        if (!signal.aborted) setFailed(true)
      } finally {
        if (!signal.aborted) setLoading(false)
      }
    }
    void load()
    return () => controller.abort()
  }, [productSlug, page, sort, retry])

  const own = currentUserId ? reviews.find((review) => review.userId === currentUserId) : undefined
  useEffect(() => {
    if (own) onOwnReviewFound?.(own)
  }, [own, onOwnReviewFound])

  return (
    <section className={s.list} aria-label="فهرست نظرات">
      {reviews.map((item) => (
        <ReviewCard
          key={item.id}
          item={item}
          own={item === own}
          onEdit={onEdit}
          onRemove={() => setDeleteId(item.id)}
        />
      ))}

      {loading ? (
        <div className={s.loading} role="status">
          <span className={s.sr}>در حال دریافت نظرات…</span>
          <div className={s.skeleton} />
          {!reviews.length && <div className={s.skeleton} />}
        </div>
      ) : failed ? (
        <div className={s.empty}>
          <p role="alert" className={s.error}>
            دریافت نظرات ممکن نشد.
          </p>
          <button
            type="button"
            className={s.secondary}
            onClick={() => {
              setFailed(false)
              setLoading(true)
              setRetry((value) => value + 1)
            }}
          >
            تلاش دوباره
          </button>
        </div>
      ) : !reviews.length ? (
        <div className={s.empty}>
          <Icon name="chat" size={32} />
          <h3 className="font-aria">
            {hasOwnReview ? 'هنوز نظری منتشر نشده است' : 'اولین نظر را شما بنویسید'}
          </h3>
          <p>
            {hasOwnReview
              ? 'می‌توانید پیش از انتشار، نظر خود را ویرایش کنید.'
              : 'تجربهٔ شما به دیگران کمک می‌کند تا راحت‌تر انتخاب کنند.'}
          </p>
        </div>
      ) : (
        hasMore && (
          <button
            type="button"
            className={s.more}
            onClick={() => {
              setLoading(true)
              setPage((value) => value + 1)
            }}
          >
            مشاهدهٔ نظرات بیشتر <Icon name="down" />
          </button>
        )
      )}

      {deleteId && (
        <DeleteDialog
          id={deleteId}
          onClose={() => setDeleteId(null)}
          onDeleted={(id) => {
            setDeleteId(null)
            setReviews((items) => items.filter((item) => item.id !== id))
            onDeleted?.(id)
          }}
        />
      )}
    </section>
  )
}

export default function ProductReviewList(props: ProductReviewListProps) {
  const [sort, setSort] = useState<Sort>(SORT_OPTIONS[0])
  return (
    <div className={'font-ray ' + s.listRoot} dir="rtl">
      {!props.hideSort && (
        <div className={s.sort} role="group" aria-label="مرتب‌سازی نظرات">
          <div className={s.sortButtons}>
            <span>
              <Icon name="sort" size={19} />
              مرتب‌سازی
            </span>
            {SORT_OPTIONS.map((option) => (
              <button
                key={option.key}
                type="button"
                aria-pressed={option.key === sort.key}
                onClick={() => setSort(option)}
              >
                {option.label}
              </button>
            ))}
          </div>
          <label className={s.sortMobile}>
            <Icon name="sort" size={17} />
            <select
              aria-label="مرتب‌سازی نظرات"
              value={sort.key}
              onChange={(event) => {
                setSort(
                  SORT_OPTIONS.find((option) => option.key === event.target.value) ??
                    SORT_OPTIONS[0]
                )
              }}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.key} value={option.key}>
                  {option.label}
                </option>
              ))}
            </select>
            <Icon name="down" size={15} />
          </label>
        </div>
      )}
      <ReviewPages
        {...props}
        sort={sort}
        key={JSON.stringify([props.productSlug, props.refreshKey, sort.key])}
      />
    </div>
  )
}
