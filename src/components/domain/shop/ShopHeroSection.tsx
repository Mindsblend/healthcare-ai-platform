'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useEffect, useState, useCallback, useMemo, useId } from 'react'
import { useUserInfo } from '@/features/shop/hooks/profile/useUserInfo'
import type { ReactElement, SVGProps } from 'react'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Pagination } from 'swiper/modules'
import 'swiper/css'
import 'swiper/css/pagination'
import { useCart } from '@/features/shop/hooks/cart/useCart'
import { useTags } from '@/features/shop/hooks/tags/useTags'

/* =========================================================
   TYPES
========================================================= */

type IconComponent = (props: SVGProps<SVGSVGElement>) => ReactElement

interface HeroCategory {
  id: string
  label: string
  href: string
  icon: IconComponent
}

interface PeekProduct {
  id: string
  title: string
  image: string
  href?: string
}

interface ShopHeroSectionProps {
  userName?: string
  savingsAmount?: number
  freeShippingThreshold?: number
  discountedProductsHref?: string
  guaranteesHref?: string
  categories?: HeroCategory[]
}

/* =========================================================
   HELPERS
========================================================= */

// ۴۵٬۶۰۰٬۰۰۰ (ارقام و جداکننده‌ی فارسی)
const toPersianDigits = (value: number) => value.toLocaleString('fa-IR')

const CARD_BASE = 'flex h-full w-full flex-col rounded-[30px] p-5 sm:p-6'

/* =========================================================
   DEFAULT DATA
========================================================= */

const defaultCategories: HeroCategory[] = [
  {
    id: 'protein',
    label: 'پروتئین',
    href: '/tags/protein',
    icon: ProteinIcon,
  },
  {
    id: 'sleep',
    label: 'خواب',
    href: '/tags/sleep',
    icon: SleepIcon,
  },
  {
    id: 'energy',
    label: 'انرژی',
    href: '/tags/energy',
    icon: EnergyIcon,
  },
  {
    id: 'skin',
    label: 'پوست',
    href: '/tags/skin',
    icon: SkinIcon,
  },
  {
    id: 'hair',
    label: 'سلامت مو',
    href: '/tags/hair',
    icon: HairIcon,
  },
  {
    id: 'immunity',
    label: 'ایمنی بدن',
    href: '/tags/immunity',
    icon: ImmunityIcon,
  },
]

const DEFAULT_PEEK_PRODUCTS: PeekProduct[] = [
  {
    id: 'honey-7-star',
    title: 'عسل 7 ستاره',
    image: '/uploads/products/6210b438-1e77-4321-b0c7-945820f0107d.png',
    href: '/products/عسل-زنده-دانش-7-ستاره',
  },
  {
    id: 'olive-oil',
    title: 'روغن زیتون',
    image: '/uploads/products/693f932a-4dd6-4a39-a807-972a93a7efb9.png',
    href: '/products/روغن-زیتون',
  },
  {
    id: 'tea',
    title: 'چای مبارک',
    image: '/uploads/products/f463ad13-eec0-4355-a08c-676168b31eeb.png',
    href: '/products/چای-مبارک',
  },
]

/* =========================================================
   TAG-BACKED CATEGORY MAPPING
========================================================= */

/**
 * Maps database tag slugs to their icon components so the existing
 * CategoriesCard keeps its visual design while navigating to
 * database-backed tag pages (/tags/[slug]).
 */
const ICONS_BY_SLUG: Record<string, IconComponent> = {
  protein: ProteinIcon,
  sleep: SleepIcon,
  energy: EnergyIcon,
  skin: SkinIcon,
  hair: HairIcon,
  immunity: ImmunityIcon,
}

function buildTagCategories(
  tags: { id: number; name: string; slug: string }[],
): HeroCategory[] {
  return tags
    .map((tag) => {
      const Icon = ICONS_BY_SLUG[tag.slug]
      if (!Icon) return null
      return {
        id: tag.slug,
        label: tag.name,
        href: `/tags/${tag.slug}`,
        icon: Icon,
      }
    })
    .filter(Boolean) as HeroCategory[]
}

/* =========================================================
   CARDS
========================================================= */

function SavingsCard({
  savingsAmount,
  freeShippingThreshold,
  href,
}: {
  savingsAmount: number
  freeShippingThreshold: number
  href: string
}) {
  const [hovered, setHovered] = useState(false)
  const [pinned, setPinned] = useState(false)
  const tooltipId = useId()
  const open = hovered || pinned

  return (
    <div className={`${CARD_BASE} relative bg-[#F2F2F2]`}>
      <button
        type="button"
        aria-label="نحوه محاسبه سود شما"
        aria-describedby={tooltipId}
        aria-expanded={open}
        onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(true)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && setHovered(false)}
        onFocus={(e) => {
          if (e.currentTarget.matches(':focus-visible')) setHovered(true)
        }}
        onBlur={() => setHovered(false)}
        onClick={() => setPinned((prev) => !prev)}
        className={`absolute top-4 left-4 z-20 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition-all duration-200 sm:top-5 sm:left-5 ${
          open
            ? 'scale-105 bg-[#161A1D] text-white'
            : 'bg-white text-[#555555] hover:bg-[#E5E5E5]'
        }`}
      >
        <QuestionIcon className="h-4 w-4" />
      </button>

      <div className="mb-1 flex h-9 w-9 items-center justify-center">
        <Image
          src="/images/coin.svg"
          width={35}
          height={35}
          alt=""
          aria-hidden="true"
          className="h-[35px] w-[35px]"
        />
      </div>

      <p className="font-aria mt-1 text-base leading-7 font-medium text-[#555555] sm:text-[17px]">
        سود شما با خرید از ما
      </p>

      <p className="font-aria mt-0.5 text-[26px] leading-[1.5] font-extrabold tracking-[-0.5px] text-black sm:mb-6 sm:text-[32px]">
        {toPersianDigits(savingsAmount)} تومان
      </p>

      <div className="font-ray mb-2.5 flex min-h-[44px] items-center gap-2 rounded-[13px] bg-[#B1C8FF] px-3 py-2 text-[11px] leading-5 font-bold text-black sm:text-[12px]">
        <TruckIcon className="h-[18px] w-[18px] shrink-0" />
        <span>
          خرید های بالای {toPersianDigits(freeShippingThreshold)} تومان، رایگان
          ارسال میشود
        </span>
      </div>

      <Link
        href="/products?discounted=1"
        className="font-ray mt-auto flex min-h-[50px] items-center justify-center rounded-[17px] bg-[#161A1D] p-2 text-center text-sm font-medium text-white transition-all duration-200 hover:bg-[#262A2E] active:scale-[0.99] sm:text-[15px]"
      >
        مشاهده محصولات تخفیف خورده
      </Link>

      {/* پنل توضیح: داخل کارت تا توسط Swiper بریده نشود */}
      <div
        id={tooltipId}
        role="tooltip"
        aria-hidden={!open}
        className={`pointer-events-none absolute inset-0 z-10 flex flex-col overflow-y-auto rounded-[30px] bg-[#161A1D] p-5 transition-all duration-300 ease-out sm:p-6 ${
          open
            ? 'translate-y-0 opacity-100'
            : 'invisible translate-y-1.5 opacity-0'
        }`}
      >
        {/* pl-9: فضای خالی برای دکمه‌ی علامت سوال */}
        <h3 className="font-aria mb-2.5 pl-9 text-[15px] leading-6 font-bold text-white sm:text-[16px]">
          سود شما چطور حساب می‌شود؟
        </h3>

        <p className="font-ray text-[12px] leading-6 font-medium text-[#C9CED4] sm:text-[12.5px]">
          مجموع تخفیف‌هایی که از ابتدای خریدتان از ما تا امروز گرفته‌اید.
        </p>

        {/* فرمول */}
        <div className="font-ray mt-2.5 rounded-[12px] bg-[#262A2E] px-3 py-2 text-center text-[11px] leading-5 font-bold text-[#B1C8FF] sm:text-[12px]">
          (قیمت اصلی − قیمت با تخفیف) × تعداد
        </div>

        {/* مثال */}
        <p className="font-ray mt-2.5 text-[11px] leading-5 font-medium text-[#9AA1A9] sm:text-[11.5px]">
          مثلاً محصول {toPersianDigits(1_000_000)} تومانی با ۲۰٪ تخفیف را{' '}
          {toPersianDigits(800_000)} تومان خریده‌اید؛{' '}
          <span className="font-bold text-white">
            {toPersianDigits(200_000)} تومان سود
          </span>
          . محصولات بدون تخفیف حساب نمی‌شوند.
        </p>
      </div>
    </div>
  )
}

function CategoriesCard({ categories }: { categories: HeroCategory[] }) {
  return (
    <div className={`${CARD_BASE} bg-[#161A1D]`}>
      <h2 className="font-aria mb-5 text-center text-[20px] leading-8 font-bold text-white sm:text-[22px]">
        دنبال حل چی می‌گردی؟
      </h2>

      {/* باکس‌ها با aspect-square هم‌اندازه‌ی ستون می‌شن و هیچ‌وقت سرریز نمی‌کنن */}
      <div className="grid flex-1 grid-cols-3 content-start gap-2.5 sm:gap-3">
        {categories.map(({ id, label, href, icon: Icon }) => (
          <Link
            key={id}
            href={href}
            className="group flex aspect-square w-full flex-col items-center justify-center rounded-[13px] bg-[#262A2E] text-center transition-all duration-200 hover:bg-[#30353A] active:scale-[0.98]"
          >
            <span className="mb-1.5 flex h-8 w-8 items-center justify-center text-white transition-transform duration-200 group-hover:-translate-y-0.5">
              <Icon className="h-[27px] w-[27px]" />
            </span>
            <span className="font-ray text-[12px] leading-5 font-bold text-white sm:text-[13px]">
              {label}
            </span>
          </Link>
        ))}
      </div>
    </div>
  )
}

function GuaranteesCard({
  products = DEFAULT_PEEK_PRODUCTS,
}: {
  href: string
  products?: PeekProduct[]
}) {
  return (
    <div className="relative isolate box-border flex h-full w-full max-w-[323px] flex-col overflow-visible rounded-[30px] border-[3px] border-[#161A1D] bg-[#F2F2F2] px-6 py-5">
      <div className="absolute -top-[1.5px] left-[33px] z-50 flex h-[19px] min-w-[65px] -translate-y-1/2 items-center justify-center rounded-full bg-[#161A1D] px-2.5">
        <span className="font-ray text-[10px] leading-4 font-bold text-white">
          +۱,۲۰۰ کالا
        </span>
      </div>

      {/* محتوای داخلی (Frame 231) */}
      <div className="flex flex-1 flex-col justify-between">
        {/* عنوان و زیرعنوان (Frame 229) */}
        <div className="flex flex-col items-start gap-1 text-right">
          <h2 className="font-aria text-[20px] leading-[26px] font-bold text-[#09090B]">
            ویترین دیجی سلامت
          </h2>
          <p className="font-ray text-[12px] leading-[19px] font-bold text-[#555555]">
            از تازه‌ترین‌ها تا پرفروش‌ترین‌ها
          </p>
        </div>

        {/* لیست ۳ محصول (Frame 230) */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-[13px]">
          {products.slice(0, 3).map((item) => (
            <Link
              href={`${item.href}`}
              key={item.id}
              className="flex h-[102px] w-[78px] flex-col items-center justify-center gap-[5px] rounded-[12.5px] border border-[#E8E8EA] bg-white px-1.5 py-[5px] sm:w-[80px]"
            >
              <div className="relative h-[60px] w-[60px] shrink-0 overflow-hidden rounded-lg bg-[#F7F7F8]">
                <Image
                  src={item.image}
                  alt={item.title}
                  fill
                  sizes="60px"
                  className="object-cover"
                />
              </div>
              <span className="font-ray w-full truncate text-center text-[12px] font-semibold text-[#555555]">
                {item.title}
              </span>
            </Link>
          ))}
        </div>

        <Link
          href={'/products'}
          className="flex h-[44px] w-full items-center justify-center gap-2 rounded-[14px] bg-[#17171A] text-white transition-colors hover:bg-[#27272A]"
        >
          <span className="font-ray text-[15px] font-medium">
            دیدن کل محصولات فروشگاه
          </span>
          <svg
            width="14"
            height="9"
            viewBox="0 0 14 9"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="shrink-0"
            aria-hidden="true"
          >
            <path
              d="M4.5 1L1 4.5M1 4.5L4.5 8M1 4.5H13"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </Link>
      </div>
    </div>
  )
}

/* =========================================================
   SECTION
========================================================= */

const ShopHeroSection = ({
  freeShippingThreshold = 3_000_000,
  discountedProductsHref = '/products?filter=discounted',
  guaranteesHref = '/guarantees',
  categories: propCategories = [],
  savingsAmount: providedSavingsAmount,
}: ShopHeroSectionProps = {}) => {
  const { userInfo } = useUserInfo()
  const { cartItems, isAuthenticated } = useCart()
  const { tags, loading: tagsLoading } = useTags()

  // Use database-backed tag slugs when no explicit categories are provided,
  // falling back to the default (hardcoded) categories while tags load.
  const categories = useMemo(() => {
    if (propCategories.length > 0) return propCategories
    if (tagsLoading || !tags?.length) return defaultCategories
    return buildTagCategories(tags)
  }, [propCategories, tags, tagsLoading])

  const [apiSavingsAmount, setApiSavingsAmount] = useState<number | null>(null)
  const [savingsLoading, setSavingsLoading] = useState(true)

  const fetchSavings = useCallback(async () => {
    if (!isAuthenticated) {
      setApiSavingsAmount(0)
      setSavingsLoading(false)
      return
    }

    try {
      setSavingsLoading(true)

      const response = await fetch('/api/shop/user/savings', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        cache: 'no-store',
      })

      if (!response.ok) {
        throw new Error(`Failed to fetch savings: ${response.status}`)
      }

      const data: { savingsAmount?: number | string } = await response.json()
      const amount = Number(data.savingsAmount)

      if (!Number.isFinite(amount) || amount < 0) {
        throw new Error('Invalid savings amount returned by API')
      }

      setApiSavingsAmount(amount)
    } catch (err) {
      console.error('Failed to fetch savings:', err)
      setApiSavingsAmount(null)
    } finally {
      setSavingsLoading(false)
    }
  }, [isAuthenticated])

  useEffect(() => {
    void fetchSavings()
  }, [fetchSavings, cartItems])

  const displayName = [userInfo?.firstName]
    .filter((name): name is string => Boolean(name?.trim()))
    .join(' ')

  const cartSavingsAmount = cartItems.reduce((total, item) => {
    const originalPrice = Number(item.product.price)
    const discountedPrice = Number(item.product.discountedPrice)
    const quantity = Number(item.quantity)

    if (
      !Number.isFinite(originalPrice) ||
      !Number.isFinite(discountedPrice) ||
      !Number.isFinite(quantity) ||
      originalPrice <= 0 ||
      discountedPrice < 0 ||
      discountedPrice >= originalPrice ||
      quantity <= 0
    ) {
      return total
    }

    return total + (originalPrice - discountedPrice) * quantity
  }, 0)

  const savingsAmount =
    typeof providedSavingsAmount === 'number' &&
    Number.isFinite(providedSavingsAmount) &&
    providedSavingsAmount >= 0
      ? providedSavingsAmount
      : (apiSavingsAmount ?? cartSavingsAmount)

  const cards = [
    {
      id: 'savings',
      node: (
        <SavingsCard
          savingsAmount={savingsAmount}
          freeShippingThreshold={freeShippingThreshold}
          href={discountedProductsHref}
        />
      ),
    },
    { id: 'categories', node: <CategoriesCard categories={categories} /> },
    { id: 'guarantees', node: <GuaranteesCard href={guaranteesHref} /> },
  ]

  return (
    <section className="mx-auto mt-10 mb-8 w-full sm:mt-16 lg:container lg:mt-11">
      <div className="mx-auto mb-5 flex max-w-3xl flex-col items-center text-center sm:mb-8">
        <h1 className="font-aria text-color-title-on-light text-[28px] leading-[1.5] font-extrabold sm:text-[34px] lg:text-[40px]">
          {displayName
            ? `${displayName} عزیز، خوش آمدی`
            : 'به دیجی سلامت خوش آمدی'}{' '}
          <span role="img" aria-label="دست تکان دادن" className="inline-block">
            👋
          </span>
        </h1>
      </div>

      <div className="lg:hidden">
        <Swiper
          modules={[Pagination]}
          pagination={{ clickable: true }}
          slidesPerView="auto"
          centeredSlides
          initialSlide={1}
          spaceBetween={12}
          grabCursor
          className="!pt-2.5 !pb-9 [--swiper-pagination-bottom:0px] [--swiper-pagination-bullet-horizontal-gap:4px] [--swiper-pagination-bullet-inactive-color:#161A1D] [--swiper-pagination-bullet-inactive-opacity:0.2] [--swiper-pagination-bullet-size:8px] [--swiper-pagination-color:#161A1D]"
        >
          {cards.map(({ id, node }) => (
            <SwiperSlide
              key={id}
              className="!h-[260px] !w-[290px] sm:!w-[323px]"
            >
              {node}
            </SwiperSlide>
          ))}
        </Swiper>
      </div>

      <div className="hidden items-stretch justify-center gap-5 lg:flex">
        {cards.map(({ id, node }) => (
          <div key={id} className="flex w-[323px]">
            {node}
          </div>
        ))}
      </div>
    </section>
  )
}

/* =========================================================
   CATEGORY ICONS
========================================================= */

function SleepIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <path
        d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function EnergyIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <path
        d="M13 3 4 14h6l-1 7 9-11h-6l1-7z"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  )
}

function SkinIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <path
        d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"
        stroke="currentColor"
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      <path
        d="M18.3 15.2l.6 1.7 1.7.6-1.7.6-.6 1.7-.6-1.7-1.7-.6 1.7-.6z"
        stroke="currentColor"
        strokeWidth={1.2}
        strokeLinejoin="round"
      />
    </svg>
  )
}

function HairIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <path
        d="M6 20v-3.2c0-1 .3-1.9 1-2.6.4-.5.6-1.1.5-1.7C7 10.8 7 9 8.4 7.2 9.6 5.6 11.6 5 13.3 5.4c1 .2 1.7 1 2.6 1.5.8.5 1.8.6 2.6 1.4.9.9 1.2 2.3.8 3.5-.3.9-1 1.6-1 2.6V20"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9 20v-2.4M12 20v-3M15 20v-2.4"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
      />
    </svg>
  )
}

function ImmunityIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <path
        d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      <path
        d="M9 12l2 2 4-4"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
      />
    </svg>
  )
}

/* =========================================================
   GENERAL ICONS
========================================================= */

function ProteinIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <path
        d="M14.8 14.8c-2.1 2.1-5.4 2.9-7.6.7-2.2-2.2-1.4-5.5.7-7.6 2.8-2.8 7.3-3.1 10-.4l.1.1c2.7 2.7 2.4 7.2-.4 10-1 1-1.8 2-1.8 3.1a1.9 1.9 0 1 1-3.7 0c0-1.1.7-2.1 1.7-3.1z"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="9.6" cy="9.6" r="1.1" fill="currentColor" />
    </svg>
  )
}

function TruckIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <path
        d="M3 7h11v9H3z"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
      <path
        d="M14 10h4l3 3v3h-7z"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
      <circle
        cx="7"
        cy="17.5"
        r="1.6"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <circle
        cx="17.5"
        cy="17.5"
        r="1.6"
        stroke="currentColor"
        strokeWidth={1.5}
      />
    </svg>
  )
}

function QuestionIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <path
        d="M9.2 9.2a2.9 2.9 0 1 1 4.1 2.6c-.8.4-1.3 1-1.3 1.9"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="17.6" r="1.1" fill="currentColor" />
    </svg>
  )
}

export default ShopHeroSection
