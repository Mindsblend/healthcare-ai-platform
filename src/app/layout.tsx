import type { Metadata } from 'next'
import localFont from 'next/font/local'
import '../../globals.css'
import PageViewTracker from '@/components/layout/PageViewTracker'
import { SessionRefresher } from '@/components/layout/SessionRefresher'
import { CartProvider } from '@/features/shop/hooks/cart/useCart'
import GuestCartMerger from '@/components/layout/GuestCartMerger'
import TopBanner from '@/components/layout/TopBanner'
import { getSession } from '@/features/auth/services/sessionService'
import OfflineBanner from '@/components/layout/ConnectionBanner'
import InstallPromptBanner from '@/components/pwa/InstallPromptBanner'
import { absoluteUrl, defaultDescription, siteName, siteUrl } from '@/lib/seo'
import { JsonLd } from '@/components/seo/JsonLd'

/* ============================
   Headers: Aria Font Family
   ============================ */
const AriaFont = localFont({
  src: [
    /* Thin */
    {
      path: '../../public/fonts/Aria/Aria-Thin.woff2',
      weight: '100',
      style: 'normal',
    },

    /* Light */
    {
      path: '../../public/fonts/Aria/Aria-Light.woff2',
      weight: '300',
      style: 'normal',
    },

    /* Regular */
    {
      path: '../../public/fonts/Aria/Aria-Regular.woff2',
      weight: '400',
      style: 'normal',
    },

    /* Medium */
    {
      path: '../../public/fonts/Aria/Aria-Medium.woff2',
      weight: '500',
      style: 'normal',
    },

    /* Bold */
    {
      path: '../../public/fonts/Aria/Aria-Bold.woff2',
      weight: '700',
      style: 'normal',
    },

    /* Extra Bold */
    {
      path: '../../public/fonts/Aria/Aria-UltraBold.woff2',
      weight: '800',
      style: 'normal',
    },

    /* Heavy */
    {
      path: '../../public/fonts/Aria/Aria-Heavy.woff2',
      weight: '900',
      style: 'normal',
    },
  ],
  variable: '--font-aria',
  display: 'swap',
})

/* ============================
   Paragraphs: Ray Font Family
   ============================ */
const RayFont = localFont({
  src: [
    /* Light - 300 */
    {
      path: '../../public/fonts/Ray/Ray-Light.woff2',
      weight: '300',
      style: 'normal',
    },

    /* Regular - 400 */
    {
      path: '../../public/fonts/Ray/Ray.woff2',
      weight: '400',
      style: 'normal',
    },

    /* Medium - 500 */
    {
      path: '../../public/fonts/Ray/Ray-Medium.woff2',
      weight: '500',
      style: 'normal',
    },

    /* Extra Bold - 700 */
    {
      path: '../../public/fonts/Ray/Ray-ExtraBold.woff2',
      weight: '700',
      style: 'normal',
    },

    /* Heavy - 900 */
    {
      path: '../../public/fonts/Ray/Ray-Black.woff2',
      weight: '900',
      style: 'normal',
    },
  ],
  variable: '--font-ray',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),

  title: {
    default: `${siteName} | محصولات سالم و ارگانیک`,
    template: `%s | ${siteName}`,
  },

  description: defaultDescription,

  applicationName: siteName,

  openGraph: {
    type: 'website',
    locale: 'fa_IR',
    siteName,
    title: `${siteName} | محصولات سالم و ارگانیک`,
    description: defaultDescription,
    url: '/',
    images: [
      {
        url: '/og/logo.svg',
        width: 1200,
        height: 630,
        alt: `${siteName} | محصولات سالم و ارگانیک`,
      },
    ],
  },

  twitter: {
    card: 'summary_large_image',
    title: `${siteName} | محصولات سالم و ارگانیک`,
    description: defaultDescription,
    images: ['/og/logo.svg'],
  },
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const session = await getSession()

  return (
    <html lang="fa" dir="rtl">
      <body
        className={`${AriaFont.variable} ${RayFont.variable} antialiased`}
        style={
          {
            '--color-primary': '#1B2024',
            '--color-secondary': '#23282D',
            '--color-accent': '#B1C8FF',
            '--color-dark-bg': '#161A1D',
            '--color-gray-text': '#6A7073',
            // add more custom colors here
          } as React.CSSProperties
        }
      >
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'Organization',
            name: siteName,
            url: siteUrl,
            logo: absoluteUrl('/og/logo.svg'),
            description: defaultDescription,
          }}
        />

        <CartProvider isAuthenticated={Boolean(session)}>
          <main>
            <SessionRefresher />
            <PageViewTracker />
            <OfflineBanner />
            <TopBanner />
            <GuestCartMerger isAuthenticated={Boolean(session)} />
            {children}
            <InstallPromptBanner />
          </main>
        </CartProvider>
      </body>
    </html>
  )
}
