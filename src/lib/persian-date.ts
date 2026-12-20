/**
 * Persian (Jalali) date utilities for the DigiSalamat review system.
 * Uses the built-in Intl API with the Persian calendar where available.
 */

/**
 * Format a Date to a Persian date string (e.g. ۱۴۰۵/۰۹/۲۹).
 * Falls back to fa-IR locale formatting if the Persian calendar is unavailable.
 */
export function formatPersianDate(date: Date | string | null): string {
  if (!date) return 'نامشخص'

  const d = typeof date === 'string' ? new Date(date) : date
  if (isNaN(d.getTime())) return 'نامشخص'

  try {
    return d.toLocaleDateString('fa-IR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      calendar: 'persian',
    })
  } catch {
    // Fallback: format as Gregorian with Persian numerals
    return toPersianNumerals(d.toLocaleDateString('fa-IR'))
  }
}

/**
 * Format a Date to a Persian date-time string.
 */
export function formatPersianDateTime(date: Date | string | null): string {
  if (!date) return 'نامشخص'

  const d = typeof date === 'string' ? new Date(date) : date
  if (isNaN(d.getTime())) return 'نامشخص'

  try {
    return d.toLocaleDateString('fa-IR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      calendar: 'persian',
    })
  } catch {
    return toPersianNumerals(d.toLocaleDateString('fa-IR'))
  }
}

/**
 * Convert Arabic/Western digits to Persian numerals (۰-۹).
 */
export function toPersianNumerals(value: string): string {
  return value.replace(/[0-9]/g, (d) => String.fromCharCode(0x0660 + parseInt(d, 10)))
}

/**
 * Convert Persian numerals back to Western digits.
 */
export function toWesternNumerals(value: string): string {
  return value.replace(/[۰-۹]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0x0660))
}

/**
 * Get a human-readable relative time in Persian (e.g. "۳ روز قبل").
 */
export function formatRelativeTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  if (isNaN(d.getTime())) return 'نامشخص'

  const now = new Date()
  const diffSeconds = Math.floor((now.getTime() - d.getTime()) / 1000)

  if (diffSeconds < 60) return 'لحظه‌ای قبل'
  if (diffSeconds < 3600) {
    const minutes = Math.floor(diffSeconds / 60)
    return `${toPersianNumerals(minutes.toString())} دقیقه قبل`
  }
  if (diffSeconds < 86400) {
    const hours = Math.floor(diffSeconds / 3600)
    return `${toPersianNumerals(hours.toString())} ساعت قبل`
  }
  if (diffSeconds < 604800) {
    const days = Math.floor(diffSeconds / 86400)
    return `${toPersianNumerals(days.toString())} روز قبل`
  }

  return formatPersianDate(d)
}
