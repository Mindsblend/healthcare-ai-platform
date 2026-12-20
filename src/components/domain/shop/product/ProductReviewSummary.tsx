'use client'

import type { ReactNode } from 'react'

import { fa, score, Star, Stars } from './ReviewUI'
import s from './ProductReviews.module.css'

interface ProductReviewSummaryProps {
  averageRating: number
  reviewCount: number
  ratingDistribution: { rating: number; count: number; percentage: number }[]
  children?: ReactNode
}

export default function ProductReviewSummary({
  averageRating,
  reviewCount,
  ratingDistribution,
  children,
}: ProductReviewSummaryProps) {
  return (
    <section className={'font-ray ' + s.summary} dir="rtl" aria-label="خلاصهٔ امتیازها">
      {reviewCount > 0 ? (
        <>
          <div className={s.scoreBox}>
            <div className={s.score}>
              <strong className="font-aria">{score.format(averageRating)}</strong>
              <span>از ۵</span>
            </div>
            <div className={s.scoreDetails}>
              <Stars rating={averageRating} />
              <span>بر اساس {fa.format(reviewCount)} نظر</span>
            </div>
          </div>
          <ul className={s.bars} aria-label="توزیع امتیازها">
            {[5, 4, 3, 2, 1].map((grade) => {
              const row = ratingDistribution.find((entry) => Number(entry.rating) === grade)
              const count = Number(row?.count) || 0
              const width = Math.max(0, Math.min(100, (100 * count) / reviewCount))
              return (
                <li key={grade} className={s.barRow}>
                  <span>
                    {fa.format(grade)}
                    <span className={s.sr}> ستاره</span>
                  </span>
                  <span className={s.smallStar}>
                    <Star />
                  </span>
                  <span className={s.track} aria-hidden="true">
                    <span style={{ width: width + '%' }} />
                  </span>
                  <span className={s.barCount}>
                    {fa.format(count)}
                    <span className={s.sr}> نظر</span>
                  </span>
                </li>
              )
            })}
          </ul>
        </>
      ) : (
        <div className={s.noScore}>
          <Stars rating={0} />
          <span>هنوز امتیازی ثبت نشده است.</span>
        </div>
      )}
      {children}
    </section>
  )
}
