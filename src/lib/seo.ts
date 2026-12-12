import type { Metadata } from 'next'

/** Canonical production domain used when no environment override is set. */
export const PRODUCTION_SITE_URL = 'https://digisalamat.life'

function resolveSiteUrl() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim()

  if (configured) {
    return configured.replace(/\/+$/, '')
  }

  // Vercel exposes the production domain automatically (without protocol).
  const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim()

  if (vercelUrl) {
    return `https://${vercelUrl.replace(/\/+$/, '')}`
  }

  return process.env.NODE_ENV === 'development'
    ? 'http://localhost:3000'
    : PRODUCTION_SITE_URL
}

export const siteUrl = resolveSiteUrl()

export const siteName = 'دیجی سلامت'

export const siteDescription =
  'فروشگاه محصولات سالم و ارگانیک؛ اطلاعات شفاف محصول، خرید مطمئن و انتخاب آگاهانه برای سبک زندگی سالم.'

export const defaultDescription = siteDescription

/** Default social sharing image (1200x630 PNG). */
export const defaultOgImage = '/og/og-image.png'

export function absoluteUrl(path = '/') {
  return new URL(path, `${siteUrl}/`).toString()
}

export function plainText(value: string | null | undefined, limit = 160) {
  const text = (value || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  return text.length > limit ? `${text.slice(0, limit - 1).trimEnd()}…` : text
}

export function pageMetadata(input: {
  title: string
  description?: string | null
  path: string
  image?: string | null
  imageAlt?: string
  type?: 'website' | 'article'
  noIndex?: boolean
  keywords?: string[]
  publishedTime?: string
  modifiedTime?: string
}): Metadata {
  const description = plainText(input.description, 160) || defaultDescription

  const url = absoluteUrl(input.path)

  const image = input.image?.trim() ? absoluteUrl(input.image) : defaultOgImage

  const imageAlt = input.imageAlt?.trim() || input.title

  const images = input.image?.trim()
    ? [
        {
          url: image,
          alt: imageAlt,
        },
      ]
    : [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: imageAlt,
        },
      ]

  return {
    title: input.title,
    description,

    ...(input.keywords?.length ? { keywords: input.keywords } : {}),

    alternates: {
      canonical: url,
    },

    robots: input.noIndex
      ? {
          index: false,
          follow: false,
        }
      : {
          index: true,
          follow: true,
        },

    openGraph: {
      title: input.title,
      description,
      url,
      siteName,
      locale: 'fa_IR',
      type: input.type ?? 'website',
      images,
      ...(input.type === 'article'
        ? {
            publishedTime: input.publishedTime,
            modifiedTime: input.modifiedTime,
          }
        : {}),
    },

    twitter: {
      card: 'summary_large_image',
      title: input.title,
      description,
      images: [image],
    },
  }
}

/**
 * Serializes JSON-LD safely for an inline <script> tag.
 *
 * `<` is escaped so a value containing `</script>` cannot terminate the tag,
 * and the two JavaScript line separators are escaped for older parsers.
 */
export function safeJsonLd(value: unknown) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}
