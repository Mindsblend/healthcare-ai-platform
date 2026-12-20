'use client'

import { useCallback, useState } from 'react'

/**
 * Interactive 1-5 star rating selector for the review submission form.
 * Supports hover preview, selected state, and keyboard interaction.
 *
 * @param value - Currently selected rating (0 = none selected)
 * @param onChange - Callback when the user selects a rating
 * @param className - Additional Tailwind classes
 * @param size - CSS size for each star (default: 24px)
 */
export function StarRatingInput({
  value = 0,
  onChange,
  className = '',
  size = 24,
}: {
  value?: number
  onChange: (rating: number) => void
  className?: string
  size?: number
}) {
  const [hoverValue, setHoverValue] = useState(0)
  const displayValue = hoverValue || value

  const starSize = `${size}px`

  const handleMouseEnter = useCallback(
    (rating: number) => {
      setHoverValue(rating)
    },
    []
  )

  const handleMouseLeave = useCallback(() => {
    setHoverValue(0)
  }, [])

  const handleClick = useCallback(
    (rating: number) => {
      onChange(rating)
    },
    [onChange]
  )

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent, rating: number) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        onChange(rating)
      }
    },
    [onChange]
  )

  return (
    <div
      className={`flex items-center gap-1 ${className}`}
      dir="ltr"
      role="radiogroup"
      aria-label="امتیاز شما به این محصول"
    >
      {[5, 4, 3, 2, 1].map((rating) => {
        const isSelected = displayValue >= rating
        const isHovered = hoverValue >= rating && !value

        return (
          <button
            key={rating}
            type="button"
            role="radio"
            aria-checked={displayValue >= rating}
            aria-label={`امتیاز ${rating}`}
            onClick={() => handleClick(rating)}
            onKeyDown={(e) => handleKeyDown(e, rating)}
            onMouseEnter={() => handleMouseEnter(rating)}
            onMouseLeave={handleMouseLeave}
            tabIndex={0}
            className="shrink-0 p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            <svg
              width={size}
              height={size}
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="transition-colors"
                style={{
                  color: isSelected || isHovered ? '#F59E0B' : '#E5E7EB',
                }}
              />
              {isSelected && (
                <path
                  d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"
                  fill="#F59E0B"
                  stroke="#F59E0B"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
            </svg>
            <span className="sr-only">
              {rating} ستاره
            </span>
          </button>
        )
      })}
    </div>
  )
}
