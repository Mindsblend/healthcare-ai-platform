'use client'

import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'

import s from './ProductReviews.module.css'

export const fa = new Intl.NumberFormat('fa-IR')
export const score = new Intl.NumberFormat('fa-IR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})
export const grades = [1, 2, 3, 4, 5] as const

const paths = {
  write: 'M15 5l4 4M4 20l4.6-1L21 6.6a2 2 0 000-2.8l-.8-.8a2 2 0 00-2.8 0L5 15.4 4 20zM13 20h8',
  close: 'M6 6l12 12M6 18L18 6',
  sort: 'M21 5H9m9 6H9m5 6H9M4 4v16m-3-3 3 3 3-3',
  down: 'M6 9l6 6 6-6',
  trash: 'M3 6h18M9 6V3h6v3M5 6l1 14q0 1 1 1h10q1 0 1-1l1-14M10 10v7m4-7v7',
  check: 'M8 12l2.5 2.5L16 9M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20z',
  bag: 'M5 7h14l1.5 13a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1zM9 9V6a3 3 0 0 1 6 0v3M9 14l2 2 4-4',
  profile: 'M20 21a8 7 0 0 0-16 0M16 7a4 4 0 1 0-8 0 4 4 0 0 0 8 0z',
  chat: 'M9 19l-6 2 1.5-5A9 9 0 1 1 9 19zM8 10h8m-8 4h5',
}

export function Icon({ name, size = 18 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  )
}

export function Star() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="100%" height="100%" fill="currentColor">
      <path d="M10.9 2.7a1.23 1.23 0 012.2 0l2.64 5.34 5.9.86a1.23 1.23 0 01.68 2.1l-4.27 4.16 1.01 5.87a1.23 1.23 0 01-1.78 1.29L12 19.55l-5.28 2.77a1.23 1.23 0 01-1.78-1.29l1.01-5.87L1.68 11a1.23 1.23 0 01.68-2.1l5.9-.86z" />
    </svg>
  )
}

export function Stars({ rating }: { rating: number }) {
  return (
    <span className={s.stars} role="img" aria-label={fa.format(rating) + ' از ۵ ستاره'} dir="rtl">
      {grades.map((grade) => {
        const fill = Math.min(1, Math.max(0, rating - grade + 1))
        return (
          <span key={grade}>
            <Star />
            <span style={{ clipPath: 'inset(0 0 0 ' + (1 - fill) * 100 + '%)' }}>
              <Star />
            </span>
          </span>
        )
      })}
    </span>
  )
}

// Only mounted in response to a user action. Native dialog handles focus and Escape.
export function ReviewDialog({
  title,
  children,
  busy,
  onClose,
}: {
  title: string
  children: ReactNode
  busy: boolean
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const heading = useId()
  useLayoutEffect(() => {
    const dialog = ref.current!
    const root = document.documentElement
    const previous = root.style.overflow
    dialog.showModal()
    root.style.overflow = 'hidden'
    return () => {
      dialog.close()
      root.style.overflow = previous
    }
  }, [])

  return (
    <dialog
      ref={ref}
      dir="rtl"
      lang="fa"
      aria-labelledby={heading}
      className={'font-ray ' + s.dialog}
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) onClose()
      }}
    >
      <div className={s.modalHeader}>
        <h2 className="font-aria" id={heading}>
          {title}
        </h2>
        <button
          type="button"
          className={s.close}
          aria-label="بستن"
          disabled={busy}
          onClick={onClose}
        >
          <Icon name="close" size={20} />
        </button>
      </div>
      {children}
    </dialog>
  )
}
