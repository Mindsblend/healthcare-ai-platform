'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import ProductReviewForm, { LoginPrompt, type ReviewFormValue } from './ProductReviewForm'
import ProductReviewList, { type ReviewItem } from './ProductReviewList'
import ProductReviewSummary from './ProductReviewSummary'
import { fa, Icon } from './ReviewUI'
import s from './ProductReviews.module.css'

export interface ReviewSummaryData {
  averageRating: number
  reviewCount: number
  ratingDistribution: { rating: number; count: number; percentage: number }[]
}

interface ProductReviewSectionProps {
  productId: number
  productSlug: string
  isAuthenticated: boolean
  currentUserId: string | null
  existingReview?: ReviewFormValue | null
  summary?: ReviewSummaryData
  /** Optional sign-in URL, including your own redirect parameter if needed. */
  loginHref?: string
}

function formValue(review: ReviewItem): ReviewFormValue {
  return { ...review, authorName: review.authorName ?? null }
}

function Reviews({
  productSlug,
  isAuthenticated,
  currentUserId,
  existingReview,
  summary,
  loginHref,
}: ProductReviewSectionProps) {
  const [fetchedStats, setFetchedStats] = useState<ReviewSummaryData>()
  const [summaryFailed, setSummaryFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  const [refreshKey, setRefreshKey] = useState(0)
  // undefined uses the server value, null means the current user deleted their review.
  const [localReview, setLocalReview] = useState<ReviewFormValue | null>()
  const [editing, setEditing] = useState<ReviewFormValue | null | undefined>(undefined)
  const [notice, setNotice] = useState('')
  const noticeRef = useRef<HTMLDivElement>(null)

  const mine = localReview === undefined ? (existingReview ?? null) : localReview
  const stats = refreshKey === 0 ? (summary ?? fetchedStats) : (fetchedStats ?? summary)
  const hasServerSummary = Boolean(summary) && refreshKey === 0

  useEffect(() => {
    if (hasServerSummary) return

    const controller = new AbortController()
    const { signal } = controller
    async function loadSummary() {
      try {
        const response = await fetch(
          '/api/shop/products/' + encodeURIComponent(productSlug) + '/reviews/summary',
          { credentials: 'include', signal }
        )
        if (!response.ok) throw new Error()
        const data = await response.json()
        if (signal.aborted) return
        if (!Number.isFinite(Number(data?.reviewCount))) throw new Error()
        setFetchedStats({
          averageRating: Number(data.averageRating) || 0,
          reviewCount: Number(data.reviewCount),
          ratingDistribution: Array.isArray(data.ratingDistribution) ? data.ratingDistribution : [],
        })
        setSummaryFailed(false)
      } catch {
        if (!signal.aborted) setSummaryFailed(true)
      }
    }
    void loadSummary()
    return () => controller.abort()
  }, [productSlug, refreshKey, hasServerSummary, retry])

  const rememberOwnReview = useCallback(
    (review: ReviewItem) => {
      if (!existingReview) {
        setLocalReview((value) => (value === undefined ? formValue(review) : value))
      }
    },
    [existingReview]
  )

  function openForm(review: ReviewFormValue | null) {
    setNotice('')
    setEditing(review)
  }

  function refresh(review: ReviewFormValue | null, message: string) {
    setLocalReview(review)
    setEditing(undefined)
    setNotice(message)
    setRefreshKey((key) => key + 1)
  }

  useEffect(() => {
    if (notice) noticeRef.current?.focus()
  }, [notice])

  const action = isAuthenticated ? (
    <button
      className={'font-aria ' + s.primary}
      type="button"
      aria-haspopup="dialog"
      onClick={() => openForm(mine)}
    >
      <Icon name="write" size={19} />
      {mine ? 'ویرایش نظر من' : 'ثبت نظر'}
    </button>
  ) : (
    <LoginPrompt loginHref={loginHref} />
  )

  return (
    <section
      id="product-reviews"
      dir="rtl"
      lang="fa"
      aria-label="نظرات محصول"
      className={'container font-ray ' + s.root}
    >
      <div className={s.grid}>
        <div className={s.heading}>
          <h2 className="font-aria text-color-title-on-light">نظرات کاربران</h2>
          {stats && stats.reviewCount > 0 && <span>{fa.format(stats.reviewCount)}</span>}
        </div>

        <div className={s.side}>
          {stats ? (
            <ProductReviewSummary {...stats}>{action}</ProductReviewSummary>
          ) : (
            <div className={s.summary}>
              {!summaryFailed && (
                <div className={s.skeleton} role="status" aria-label="دریافت امتیازها" />
              )}
              {action}
            </div>
          )}

          {summaryFailed && !hasServerSummary && (
            <div className={s.summaryError} role="alert">
              امتیازها به‌روز نشدند.
              <button
                type="button"
                onClick={() => {
                  setSummaryFailed(false)
                  setRetry((value) => value + 1)
                }}
              >
                تلاش دوباره
              </button>
            </div>
          )}

          {notice && (
            <div ref={noticeRef} className={s.notice} tabIndex={-1} role="status">
              <Icon name="check" size={20} />
              <span>{notice}</span>
              <button type="button" aria-label="بستن پیام" onClick={() => setNotice('')}>
                <Icon name="close" size={16} />
              </button>
            </div>
          )}
        </div>

        <ProductReviewList
          productSlug={productSlug}
          currentUserId={isAuthenticated ? currentUserId : null}
          refreshKey={refreshKey}
          onOwnReviewFound={rememberOwnReview}
          hasOwnReview={isAuthenticated && Boolean(mine)}
          onEdit={(item) => openForm(formValue(item))}
          onDeleted={() => refresh(null, 'نظر شما حذف شد.')}
          hideSort={stats != null && stats.reviewCount < 2}
        />
      </div>

      {editing !== undefined && isAuthenticated && (
        <ProductReviewForm
          productSlug={productSlug}
          isAuthenticated={isAuthenticated}
          existingReview={editing}
          onClose={() => setEditing(undefined)}
          onSuccess={refresh}
        />
      )}
    </section>
  )
}

export default function ProductReviewSection(props: ProductReviewSectionProps) {
  // Clear drafts, sort and local results when the product or account changes.
  return (
    <Reviews
      {...props}
      key={JSON.stringify([
        props.productId,
        props.productSlug,
        props.isAuthenticated,
        props.currentUserId,
      ])}
    />
  )
}
