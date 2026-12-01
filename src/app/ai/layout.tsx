import type { Metadata } from 'next'

import Footer from '@/components/layout/Footer'
import CallToAction from '@/components/layout/CallToAction'
import NavbarWrapper from '@/components/layout/NavbarWrapper'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  title: 'تحلیل هوش مصنوعی سلامت',
  description:
    'با تحلیل هوش مصنوعی دیجی سلامت، اولویت‌های سلامتی خود را بشناسید و محصولات مناسب سبک زندگی سالم را انتخاب کنید.',
  path: '/ai',
})

export default function AILayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <NavbarWrapper />
      {children}
      <CallToAction />
      <Footer />
    </>
  )
}
