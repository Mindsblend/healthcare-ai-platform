import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/seo'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/api/',
          '/dashboard',
          '/profile',
          '/cart',
          '/order',
          '/payment',
          '/auth',
          '/ai-test',
          '/offline',
        ],
      },
    ],

    sitemap: `${siteUrl}/sitemap.xml`,

    // Used by Yandex to detect the canonical host.
    host: siteUrl,
  }
}
