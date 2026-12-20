'use client'

import { useId, useRef, useState, type FormEvent } from 'react'

import { fa, grades, Icon, ReviewDialog, Star } from './ReviewUI'
import s from './ProductReviews.module.css'

export interface ReviewFormValue {
  id: string
  authorName: string | null
  rating: number
  title?: string | null
  comment: string
  status: string
}

interface ProductReviewFormProps {
  productSlug: string
  isAuthenticated: boolean
  existingReview?: ReviewFormValue | null
  onSuccess?: (review: ReviewFormValue, message: string) => void
  /** Supply onClose to present the form in a dialog. */
  onClose?: () => void
  loginHref?: string
}

const MAX_NAME = 60
const MAX_COMMENT = 2000
const descriptions = ['انتخاب امتیاز', 'خیلی بد', 'بد', 'متوسط', 'خوب', 'عالی']
type Errors = Partial<Record<'rating' | 'authorName' | 'comment' | 'server', string>>

export function LoginPrompt({ loginHref }: { loginHref?: string }) {
  return loginHref ? (
    <a className={'font-aria ' + s.primary} href={loginHref}>
      <Icon name="profile" /> ورود برای ثبت نظر
    </a>
  ) : (
    <p className={s.loginPrompt}>
      <Icon name="profile" size={20} />
      برای ثبت نظر، از منوی حساب کاربری وارد شوید یا ثبت‌نام کنید.
    </p>
  )
}

export default function ProductReviewForm({
  productSlug,
  isAuthenticated,
  existingReview,
  onSuccess,
  onClose,
  loginHref,
}: ProductReviewFormProps) {
  const id = useId()
  const form = useRef<HTMLFormElement>(null)
  const [authorName, setAuthorName] = useState(existingReview?.authorName ?? '')
  const [rating, setRating] = useState(existingReview?.rating ?? 0)
  const [hovered, setHovered] = useState(0)
  const [comment, setComment] = useState(existingReview?.comment ?? '')
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const title = existingReview ? 'ویرایش نظر من' : 'ثبت نظر'
  const selected = hovered || rating

  const clearError = (key: keyof Errors) => {
    if (errors[key] || errors.server) {
      setErrors((previous) => ({ ...previous, [key]: undefined, server: undefined }))
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || !isAuthenticated) return

    const name = authorName.trim()
    const text = comment.trim()
    const next: Errors = {}
    if (!Number.isInteger(rating) || rating < 1 || rating > 5)
      next.rating = 'از ۱ تا ۵ ستاره انتخاب کنید.'
    if (name.length < 2 || name.length > MAX_NAME)
      next.authorName = 'نام نمایشی باید بین ۲ تا ۶۰ نویسه باشد.'
    if (text.length < 5 || text.length > MAX_COMMENT)
      next.comment = 'نظر شما باید بین ۵ تا ۲۰۰۰ نویسه باشد.'

    setErrors(next)
    const field = Object.keys(next)[0]
    if (field) {
      form.current
        ?.querySelector<HTMLInputElement | HTMLTextAreaElement>('[name="' + field + '"]')
        ?.focus()
      return
    }

    setBusy(true)
    try {
      const url = existingReview
        ? '/api/shop/reviews/' + encodeURIComponent(existingReview.id)
        : '/api/shop/products/' + encodeURIComponent(productSlug) + '/reviews'
      const response = await fetch(url, {
        method: existingReview ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ authorName: name, rating, comment: text }),
      })
      const data = await response.json().catch(() => null)
      if (!response.ok || !data?.review?.id) {
        const message = data?.error?.message
        setErrors({
          server:
            typeof message === 'string' && message.trim()
              ? message
              : 'ثبت نظر تأیید نشد. لطفاً دوباره تلاش کنید.',
        })
        return
      }
      onSuccess?.(
        data.review,
        existingReview
          ? 'تغییرات ذخیره شد. نظر شما پس از تأیید دوباره نمایش داده می‌شود.'
          : 'نظر شما ثبت شد و پس از تأیید نمایش داده می‌شود.'
      )
    } catch {
      setErrors({ server: 'ارتباط با سرور برقرار نشد. لطفاً دوباره تلاش کنید.' })
    } finally {
      setBusy(false)
    }
  }

  const content = !isAuthenticated ? (
    <LoginPrompt loginHref={loginHref} />
  ) : (
    <form
      ref={form}
      onSubmit={submit}
      noValidate
      aria-label={title}
      aria-busy={busy}
      className={s.form}
    >
      <fieldset
        className={s.ratingField}
        disabled={busy}
        aria-describedby={errors.rating ? id + '-rating-error' : undefined}
      >
        <legend>امتیاز شما به این محصول</legend>
        <div className={s.ratingLine}>
          <div className={s.choices} onMouseLeave={() => setHovered(0)}>
            {grades.map((grade) => (
              <label
                key={grade}
                className={s.choice}
                data-on={grade <= selected}
                onPointerMove={(event) => {
                  if (event.pointerType === 'mouse') setHovered(grade)
                }}
              >
                <input
                  type="radio"
                  name="rating"
                  value={grade}
                  checked={rating === grade}
                  aria-label={fa.format(grade) + ' ستاره، ' + descriptions[grade]}
                  required
                  aria-invalid={Boolean(errors.rating)}
                  onKeyDown={() => setHovered(0)}
                  onChange={() => {
                    setRating(grade)
                    clearError('rating')
                  }}
                />
                <span>
                  <Star />
                </span>
              </label>
            ))}
          </div>
          <span className={s.ratingHint} aria-hidden="true">
            {descriptions[selected]}
          </span>
        </div>
        {errors.rating && (
          <p id={id + '-rating-error'} className={s.error} role="alert">
            {errors.rating}
          </p>
        )}
      </fieldset>

      <div className={s.field}>
        <label htmlFor={id + '-name'}>نام نمایشی</label>
        <input
          id={id + '-name'}
          name="authorName"
          type="text"
          autoComplete="name"
          required
          placeholder="نامی که کنار نظرتان نمایش داده می‌شود"
          maxLength={MAX_NAME}
          value={authorName}
          disabled={busy}
          aria-invalid={Boolean(errors.authorName)}
          aria-describedby={errors.authorName ? id + '-name-error' : undefined}
          onChange={(event) => {
            setAuthorName(event.target.value)
            clearError('authorName')
          }}
        />
        {errors.authorName && (
          <p id={id + '-name-error'} className={s.error} role="alert">
            {errors.authorName}
          </p>
        )}
      </div>

      <div className={s.field}>
        <div className={s.labelRow}>
          <label htmlFor={id + '-comment'}>نظر شما</label>
          <span dir="ltr" id={id + '-count'}>
            {fa.format(comment.length)} / {fa.format(MAX_COMMENT)}
          </span>
        </div>
        <textarea
          id={id + '-comment'}
          name="comment"
          rows={4}
          required
          placeholder="تجربه‌تان از استفاده از این محصول چطور بود؟"
          maxLength={MAX_COMMENT}
          value={comment}
          disabled={busy}
          aria-invalid={Boolean(errors.comment)}
          aria-describedby={errors.comment ? id + '-comment-error' : id + '-count'}
          onChange={(event) => {
            setComment(event.target.value)
            clearError('comment')
          }}
        />
        {errors.comment && (
          <p id={id + '-comment-error'} className={s.error} role="alert">
            {errors.comment}
          </p>
        )}
      </div>

      <p className={s.hint}>نظر شما پس از بررسی منتشر می‌شود.</p>
      {errors.server && (
        <p className={s.error} role="alert">
          {errors.server}
        </p>
      )}
      <div className={s.actions}>
        <button type="submit" disabled={busy} className={'font-aria ' + s.primary}>
          {busy ? 'در حال ذخیره…' : existingReview ? 'ذخیره تغییرات' : 'ثبت نظر'}
        </button>
        {onClose && (
          <button type="button" disabled={busy} onClick={onClose} className={s.secondary}>
            انصراف
          </button>
        )}
      </div>
    </form>
  )

  return onClose ? (
    <ReviewDialog title={title} busy={busy} onClose={onClose}>
      {content}
    </ReviewDialog>
  ) : (
    <section className={'font-ray ' + s.standalone} dir="rtl" aria-label={title}>
      <h2 className="font-aria">{title}</h2>
      {content}
    </section>
  )
}
