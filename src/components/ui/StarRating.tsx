'use client'

import { useMemo } from 'react'

/**
 * Renders a static star rating visualization (read-only).
 * Used for displaying average ratings and individual review ratings.
 *
 * @param rating - Numeric rating value (0-5), can be fractional
 * @param size - CSS size for each star (default: 20px)
 * @param className - Additional Tailwind classes
 * @param showLabel - Whether to include an accessible text label
 */
export function StarRating({
  rating,
  size = 20,
  className = '',
  showLabel = false,
}: {
  rating: number
  size?: number
  className?: string
  showLabel?: boolean
}) {
  const fullStars = Math.floor(rating)
  const hasHalfStar = rating % 1 !== 0
  const emptyStars = 5 - Math.ceil(rating)

  const stars = useMemo(() => {
    const items: Array<'full' | 'half' | 'empty'> = []
    for (let i = 0; i < fullStars; i++) items.push('full')
    if (hasHalfStar) items.push('half')
    for (let i = 0; i < emptyStars; i++) items.push('empty')
    return items
  }, [fullStars, hasHalfStar, emptyStars])

  const label = useMemo(
    () => `امتیاز ${rating.toFixed(1)} از ۵`,
    [rating]
  )

  const starSize = `${size}px`

  return (
    <div
      className={`flex items-center gap-1 ${className}`}
      dir="ltr"
      aria-label={showLabel ? label : undefined}
    >
      {stars.map((type, index) => {
        const isFull = type === 'full'
        const isHalf = type === 'half'

        return (
          <svg
            key={index}
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="shrink-0"
          >
            {/* Star outline */}
            <path
              d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="transition-colors"
              style={{
                color:
                  isFull || isHalf
                    ? '#F59E0B' // amber-500
                    : '#E5E7EB', // gray-200
              }}
            />
            {/* Half star fill (top half) */}
            {isHalf && (
              <path
                d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2z"
                fill="#F59E0B"
                stroke="#F59E0B"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="transition-colors"
              />
            )}
            {/* Full star fill */}
            {isFull && !isHalf && (
              <path
                d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"
                fill="#F59E0B"
                stroke="#F59E0B"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="transition-colors"
              />
            )}
          </svg>
        )
      })}
    </div>
  )
}
