import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/seo'

export default function robots(): MetadataRoute.Robots {
  const disallow = [
    '/api/',
    '/dashboard',
    '/profile',
    '/cart',
    '/order',
    '/payment',
    '/auth',
    '/ai-test',
    '/offline',
  ]

  return {
    rules: [
      {
        userAgent: ['Googlebot', 'Google-InspectionTool'],
        allow: [
          '/',
          '/api/shop/products/*/reviews$',
          '/api/shop/products/*/reviews?',
          '/api/shop/products/*/reviews/summary$',
        ],
        disallow,
      },
      {
        userAgent: '*',
        allow: '/',
        disallow,
      },
    ],

    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  }
}
