'use client'

import {
  Suspense,
  memo,
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from 'react'
import Image from 'next/image'
import { useRouter, useSearchParams } from 'next/navigation'

import { useProductsPreview } from '@/features/shop/hooks/products/useProductsPreview'
import { useCategories } from '@/features/shop/hooks/categories/useCategories'

import Product from '@/components/layout/Product'
import PriceRangeSlider from '@/components/domain/shop/product/PriceRangeSlider'
import LoadingBar from '@/components/layout/LoadingBar'

/* =========================================================
   Constants & types
========================================================= */

const PRICE_MIN = 0
const PRICE_MAX = 1_000_000

const ITEMS_PER_PAGE = 9

// مکث کوتاه قبل از ظاهر شدن بچ بعدی: هم اسکلتون واقعاً یک لحظه دیده بشه،
// هم ۹ کارت با هم یهویی داخل صفحه پاپ نکنن (روی موبایل باعث جنک می‌شه)
const LOAD_MORE_DELAY_MS = 350

const MOBILE_QUERY = '(max-width: 639px)'

// انیمیشن شیت‌های موبایل (فیلتر / مرتب‌سازی)
// ورود کمی آهسته‌تر و با ease نرم (شبیه iOS)، خروج سریع‌تر و ease-in؛
// کلاس‌ها literal نوشته شدن تا Tailwind اسکنشون کنه
const SHEET_ENTER_TIMING = 'duration-[350ms] ease-[cubic-bezier(0.32,0.72,0,1)]'
const SHEET_EXIT_TIMING = 'duration-[250ms] ease-[cubic-bezier(0.4,0,1,1)]'
const SHEET_EXIT_MS = 250

type SortKey = 'default' | 'price-asc' | 'price-desc'

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: 'default', label: 'پیش‌فرض' },
  { key: 'price-asc', label: 'ارزان‌ترین' },
  { key: 'price-desc', label: 'گران‌ترین' },
]

type PriceRange = {
  min: number
  max: number
}

const fmt = (n: number) => n.toLocaleString('fa-IR')

/* =========================================================
   Small helpers
========================================================= */

function useIsMobile() {
  const subscribe = useCallback((onChange: () => void) => {
    const mql = window.matchMedia(MOBILE_QUERY)

    mql.addEventListener('change', onChange)

    return () => {
      mql.removeEventListener('change', onChange)
    }
  }, [])

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(MOBILE_QUERY).matches,
    () => false,
  )
}

/* =========================================================
   Icons
========================================================= */

function SortIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7 4v16M7 20l-3-3M7 20l3-3M17 20V4M17 4l-3 3M17 4l3 3" />
    </svg>
  )
}

function CloseIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 13l4 4L19 7" />
    </svg>
  )
}

/* =========================================================
   Chips
========================================================= */

function Chip({
  active,
  size = 'md',
  onClick,
  children,
}: {
  active?: boolean
  size?: 'md' | 'sm'
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`font-ray flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border font-medium whitespace-nowrap transition ${
        size === 'sm' ? 'h-9 px-3.5 text-[13px]' : 'h-10 px-4 text-sm'
      } ${
        active
          ? 'border-black bg-black text-white'
          : 'border-gray-200 bg-white text-black hover:border-gray-400'
      }`}
    >
      {children}
    </button>
  )
}

function RemovableChip({
  label,
  onRemove,
  className = '',
}: {
  label: string
  onRemove: () => void
  className?: string
}) {
  return (
    <span
      className={`font-ray inline-flex h-8 items-center gap-1.5 rounded-full bg-[#f2f2f2] pr-3 pl-1.5 text-xs font-medium text-black ${className}`}
    >
      {label}

      <button
        type="button"
        onClick={onRemove}
        aria-label={`حذف ${label}`}
        className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-gray-500 transition hover:bg-gray-300 hover:text-black"
      >
        <CloseIcon size={12} />
      </button>
    </span>
  )
}

/* =========================================================
   Bottom Sheet
========================================================= */

function BottomSheet({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
}) {
  // mounted: بعد از بسته شدن، تا آخر انیمیشن خروج داخل DOM می‌مونه
  const [mounted, setMounted] = useState(false)

  // entered: دو فریم بعد از mount شدن true می‌شه تا مرورگر اول حالت «بسته» رو
  // رندر کنه و ترنزیشن ورود واقعاً اجرا بشه (و از هزینه‌ی mount محتوا جدا باشه)
  const [entered, setEntered] = useState(false)

  useEffect(() => {
    if (open) {
      setMounted(true)

      let raf2 = 0
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => setEntered(true))
      })

      return () => {
        cancelAnimationFrame(raf1)
        cancelAnimationFrame(raf2)
      }
    }

    setEntered(false)

    // بعد از تموم شدن ترنزیشن خروج از DOM حذف می‌شه
    const timeout = setTimeout(() => setMounted(false), SHEET_EXIT_MS + 50)

    return () => clearTimeout(timeout)
  }, [open])

  useEffect(() => {
    if (!open) return

    const previousOverflow = document.body.style.overflow

    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  useEffect(() => {
    if (!open) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', onKeyDown)

    return () => {
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose])

  if (!open && !mounted) return null

  // برای بسته شدن مستقیم از prop مشتق می‌شه (نه از state) تا انیمیشن خروج
  // در همون commit اول شروع بشه و منتظر effect نمی‌مونه
  const isVisible = open && entered

  // ترنزیشن با timing حالت «مقصد» اجرا می‌شه
  const timing = isVisible ? SHEET_ENTER_TIMING : SHEET_EXIT_TIMING

  return (
    <div
      className={`fixed inset-0 z-50 lg:hidden ${
        open ? '' : 'pointer-events-none'
      }`}
    >
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`absolute inset-0 touch-none bg-black/40 transition-opacity motion-reduce:transition-none ${timing} ${
          isVisible ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`absolute inset-x-0 bottom-0 flex max-h-[85dvh] flex-col rounded-t-3xl bg-white shadow-2xl transition-transform will-change-transform motion-reduce:transition-none ${timing} ${
          isVisible ? 'translate-y-0' : 'translate-y-full'
        }`}
      >
        <div className="flex justify-center pt-3">
          <span className="h-1.5 w-12 rounded-full bg-gray-300" />
        </div>

        <div className="flex items-center justify-between px-5 pt-4 pb-3">
          <h3 className="font-aria text-color-title-on-light text-[18px] font-bold">
            {title}
          </h3>

          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#f2f2f2] text-gray-500 transition hover:bg-gray-200"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-4">
          {children}
        </div>

        {footer && (
          <div className="border-t border-gray-100 bg-white px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}

/* =========================================================
   Filter section
========================================================= */

function FilterSection({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  const [open, setOpen] = useState(true)

  return (
    <div className="mt-4 first:mt-0">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center justify-between rounded-md bg-[#f2f2f2] px-4 py-3"
      >
        <h3 className="font-aria text-color-title-on-light text-sm font-bold">
          {title}
        </h3>

        <span className={`transition ${open ? 'rotate-180' : ''}`}>
          <Image src="/images/dropdown.svg" alt="" width={14} height={12} />
        </span>
      </button>

      {open && <div className="mt-3">{children}</div>}
    </div>
  )
}

/* =========================================================
   Skeletons
========================================================= */

function ProductCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="animate-pulse overflow-hidden rounded-2xl border border-gray-100 p-3"
    >
      <div className="aspect-square w-full rounded-xl bg-gray-200" />

      <div className="mt-3 h-4 w-4/5 rounded-full bg-gray-200" />

      <div className="mt-2 h-4 w-2/5 rounded-full bg-gray-200" />

      <div className="mt-3 h-5 w-1/3 rounded-full bg-gray-200" />
    </div>
  )
}

function ProductRowSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex animate-pulse items-center gap-3 border-b border-gray-100 py-3"
    >
      <div className="h-20 w-20 shrink-0 rounded-xl bg-gray-200" />

      <div className="flex-1 space-y-2.5">
        <div className="h-4 w-4/5 rounded-full bg-gray-200" />
        <div className="h-4 w-2/5 rounded-full bg-gray-200" />
        <div className="h-4 w-1/4 rounded-full bg-gray-200" />
      </div>
    </div>
  )
}

// بیرون کامپوننت تا هر رندر دوباره ساخته نشن
const INITIAL_SKELETON_KEYS = Array.from({ length: ITEMS_PER_PAGE })
const LOAD_MORE_SKELETON_KEYS = Array.from({ length: 3 })

/* =========================================================
   Empty state
========================================================= */

function EmptyState({
  message,
  suggestion,
  onReset,
}: {
  message: string
  suggestion: string
  onReset: () => void
}) {
  return (
    <div className="flex min-h-[50vh] w-full flex-col items-center justify-center py-16 text-center">
      <div className="mb-6 rounded-full bg-gray-100 p-6">
        <svg
          className="h-14 w-14 text-gray-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      </div>

      <h3 className="font-aria mb-3 text-xl font-bold text-gray-800 sm:text-2xl">
        {message}
      </h3>

      <p className="font-ray mb-8 text-sm text-gray-500 sm:text-base">
        {suggestion}
      </p>

      <button
        type="button"
        onClick={onReset}
        className="font-ray cursor-pointer rounded-full bg-black px-8 py-3 text-white transition hover:bg-gray-800"
      >
        حذف همه فیلترها
      </button>
    </div>
  )
}

/* =========================================================
   Products grid (memoized)
   ---------------------------------------------------------
   جدا شده و با memo پوشونده شده تا وقتی state‌های بی‌ربط به
   لیست عوض می‌شن (مثلاً کشیدن اسلایدر قیمت، باز/بسته شدن شیت
   فیلتر یا مرتب‌سازی)، React مجبور نباشه کل لیست محصولات رو
   دوباره reconcile کنه. چون currentData/emptyMessage/... همه
   با useMemo/useCallback در بالا stable نگه داشته شدن، این
   memo واقعاً re-render رو skip می‌کنه.
========================================================= */

type ProductItem = ReturnType<
  typeof useProductsPreview
>['productsPreview'][number]

// محصول وقتی تخفیف‌خورده حساب می‌شه که discount > 0 باشه،
// یا discountedPrice عددی و کمتر از قیمت اصلی باشه
const isDiscounted = (product: ProductItem) =>
  (typeof product.discount === 'number' && product.discount > 0) ||
  (typeof product.discountedPrice === 'number' &&
    product.discountedPrice > 0 &&
    product.discountedPrice < product.price)

type ProductsGridProps = {
  isMobile: boolean
  loading: boolean
  currentData: ProductItem[]
  isLoadingMore: boolean
  hasMore: boolean
  totalFilteredCount: number
  sentinelRef: RefObject<HTMLDivElement | null>
  emptyMessage: string
  emptySuggestion: string
  onReset: () => void
}

const ProductsGrid = memo(function ProductsGrid({
  isMobile,
  loading,
  currentData,
  isLoadingMore,
  hasMore,
  totalFilteredCount,
  sentinelRef,
  emptyMessage,
  emptySuggestion,
  onReset,
}: ProductsGridProps) {
  // بار اول: به‌جای فلش خالی/اسپینر، اسکلتون واقعی و هم‌شکل با گرید نهایی
  if (loading) {
    return isMobile ? (
      <div className="flex flex-col">
        {INITIAL_SKELETON_KEYS.map((_, index) => (
          <ProductRowSkeleton key={`initial-skeleton-row-${index}`} />
        ))}
      </div>
    ) : (
      <div className="grid w-full grid-cols-2 gap-4 xl:grid-cols-3">
        {INITIAL_SKELETON_KEYS.map((_, index) => (
          <ProductCardSkeleton key={`initial-skeleton-card-${index}`} />
        ))}
      </div>
    )
  }

  if (currentData.length === 0) {
    return (
      <EmptyState
        message={emptyMessage}
        suggestion={emptySuggestion}
        onReset={onReset}
      />
    )
  }

  return (
    <>
      {isMobile ? (
        <div className="flex flex-col">
          {currentData.map((product) => (
            <Product key={product.id} product={product} variant="row" />
          ))}

          {isLoadingMore &&
            LOAD_MORE_SKELETON_KEYS.map((_, index) => (
              <ProductRowSkeleton key={`more-skeleton-row-${index}`} />
            ))}
        </div>
      ) : (
        <div className="grid w-full grid-cols-2 gap-4 xl:grid-cols-3">
          {currentData.map((product) => (
            <Product key={product.id} product={product} />
          ))}

          {isLoadingMore &&
            LOAD_MORE_SKELETON_KEYS.map((_, index) => (
              <ProductCardSkeleton key={`more-skeleton-card-${index}`} />
            ))}
        </div>
      )}

      {/* سنسور اسکرول بی‌نهایت: وقتی این المنت دیده بشه، بچ بعدی لود می‌شه */}
      <div ref={sentinelRef} aria-hidden="true" className="h-px w-full" />

      {!hasMore && !isLoadingMore && totalFilteredCount > ITEMS_PER_PAGE && (
        <div className="font-ray py-8 text-gray-600">
          <section className="digisalamat-seo-content space-y-6 text-sm leading-8 sm:text-base">
            <h2 className="text-xl leading-relaxed font-extrabold text-gray-900 sm:text-2xl">
              خرید آنلاین محصولات سالم و طبیعی از دیجی سلامت
            </h2>

            <p>
              <strong className="font-bold text-gray-800">دیجی سلامت</strong>{' '}
              فروشگاه اینترنتی محصولات سالم، طبیعی و متنوع است که تلاش می‌کند
              نیازهای روزمره شما را برای انتخاب سبک زندگی سالم‌تر فراهم کند. در
              این فروشگاه می‌توانید انواع محصولات غذایی، خوراکی‌های طبیعی،
              فرآورده‌های گیاهی، محصولات مراقبت از پوست و مو و کالاهای بهداشتی
              را مشاهده و به‌صورت آنلاین خریداری کنید. از{' '}
              <a
                href="/products/عسل-سه-ستاره"
                className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
              >
                عسل طبیعی
              </a>
              ،{' '}
              <a
                href="/products/روغن-زیتون"
                className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
              >
                روغن زیتون
              </a>{' '}
              و{' '}
              <a
                href="/products/ارده-کنجد"
                className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
              >
                ارده کنجد
              </a>{' '}
              گرفته تا دمنوش‌های گیاهی، ادویه‌جات، محصولات مراقبتی و شوینده‌های
              کاربردی، مجموعه‌ای متنوع از محصولات در دیجی سلامت گردآوری شده‌اند
              تا انتخاب و خرید برای شما آسان‌تر باشد.
            </p>

            <section className="space-y-2">
              <h3 className="text-lg font-bold text-gray-800 sm:text-xl">
                محصولات غذایی و خوراکی‌های طبیعی
              </h3>
              <p>
                در دیجی سلامت می‌توانید انواع محصولات غذایی و خوراکی‌های
                پرکاربرد را پیدا کنید.{' '}
                <a
                  href="/products/عسل-سه-ستاره"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  عسل طبیعی
                </a>
                ،{' '}
                <a
                  href="/products/حلوا-ارده-عسلی"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  حلوا ارده
                </a>
                ،{' '}
                <a
                  href="/products/سه-شیره"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  سه شیره
                </a>
                ،{' '}
                <a
                  href="products/کشک-پودری"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  کشک پودری
                </a>
                ،{' '}
                <a
                  href="/products/روغن-زیتون"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  روغن زیتون
                </a>
                ،{' '}
                <a
                  href="products/روغن-ارده-کنجد"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  روغن کنجد
                </a>
                ،{' '}
                <a
                  href="/products/سرکه-انگور-انگیزه"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  سرکه انگور
                </a>
                ،{' '}
                <a
                  href="/products/سرکه-سیب"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  سرکه سیب
                </a>
                ،{' '}
                <a
                  href="/products/زعفران-دختر-پیچ"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  زعفران
                </a>
                ، نان و پاستا از جمله محصولاتی هستند که برای مصرف روزانه و تهیه
                وعده‌های غذایی در دسترس شما قرار دارند.
              </p>
            </section>

            <section className="space-y-2">
              <h3 className="text-lg font-bold text-gray-800 sm:text-xl">
                عسل، ارده و فرآورده‌های طبیعی
              </h3>
              <p>
                عسل و فرآورده‌های کنجدی از محصولات متنوع فروشگاه دیجی سلامت
                هستند. انواع{' '}
                <a
                  href="/products/عسل-دانش"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  عسل دانش
                </a>
                ،{' '}
                <a
                  href="/products/عسل-شاهانی"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  عسل شاهانی
                </a>
                ،{' '}
                <a
                  href="/products/ارده-کنجد-سبوس-دار"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  ارده کنجد سبوس‌دار
                </a>
                ،{' '}
                <a
                  href="/products/حلوا-ارده-عسلی"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  حلوا ارده عسلی
                </a>{' '}
                و{' '}
                <a
                  href="/products/روغن-ارده-کنجد"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  روغن ارده کنجد
                </a>{' '}
                را می‌توانید بررسی کنید و متناسب با نیاز و سلیقه خود سفارش دهید.
              </p>
            </section>

            <section className="space-y-2">
              <h3 className="text-lg font-bold text-gray-800 sm:text-xl">
                ادویه‌جات و گیاهان معطر
              </h3>
              <p>
                برای ایجاد تنوع در طعم و عطر غذاها، مجموعه‌ای از ادویه‌ها و
                گیاهان معطر در دیجی سلامت عرضه می‌شود.{' '}
                <a
                  href="/products/دارچین-قلم"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  دارچین قلم
                </a>
                ،{' '}
                <a
                  href="/products/دارچین-نرم"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  دارچین نرم
                </a>
                ،{' '}
                <a
                  href="/products/فلفل-سیاه-نرم"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  فلفل سیاه
                </a>
                ،{' '}
                <a
                  href="/products/زنجبیل-نرم"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  زنجبیل
                </a>
                ،{' '}
                <a
                  href="/products/سماق"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  سماق
                </a>
                ،{' '}
                <a
                  href="/products/هل"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  هل
                </a>
                ،{' '}
                <a
                  href="/products/سیاه-دانه"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  سیاه‌دانه
                </a>{' '}
                و{' '}
                <a
                  href="/products/زعفران-دختر-پیچ"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  زعفران
                </a>{' '}
                از جمله محصولات این دسته هستند که می‌توانید به‌صورت آنلاین تهیه
                کنید.
              </p>
            </section>

            <section className="space-y-2">
              <h3 className="text-lg font-bold text-gray-800 sm:text-xl">
                دمنوش‌ها و شربت‌های گیاهی
              </h3>
              <p>
                اگر به نوشیدنی‌های سنتی و طعم‌های گیاهی علاقه دارید، می‌توانید
                انواع دمنوش و شربت را در دیجی سلامت مشاهده کنید.{' '}
                <a
                  href="/products/چای-مبارک"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  چای مبارک
                </a>
                ،{' '}
                <a
                  href="/products/شربت-نعناع"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  شربت نعناع
                </a>
                ،{' '}
                <a
                  href="/products/شربت-پنیرک"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  شربت پنیرک
                </a>
                ،{' '}
                <a
                  href="/products/شربت-گل-گاوزبان"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  شربت گل گاوزبان
                </a>{' '}
                و{' '}
                <a
                  href="/products/سکنجبین-عسلی"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  سکنجبین عسلی
                </a>{' '}
                از جمله محصولات این بخش هستند.
              </p>
            </section>

            <section className="space-y-2">
              <h3 className="text-lg font-bold text-gray-800 sm:text-xl">
                محصولات مراقبت از پوست و مو
              </h3>
              <p>
                دیجی سلامت علاوه بر محصولات غذایی، مجموعه‌ای از محصولات مراقبت
                شخصی و زیبایی را نیز ارائه می‌کند.{' '}
                <a
                  href="/products/شامپو-۴۰-گیاه-موی-چرب"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  شامپو ۴۰ گیاه موهای چرب
                </a>
                ،{' '}
                <a
                  href="/products/شامپو-۴۰-گیاه-موی-خشک"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  شامپو ۴۰ گیاه موهای خشک
                </a>
                ،{' '}
                <a
                  href="/products/شامپو-۴۰-گیاه-موی-معمولی"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  شامپو ۴۰ گیاه موهای معمولی
                </a>
                ،{' '}
                <a
                  href="/products/نرم-کننده-مو"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  نرم‌کننده مو
                </a>
                ،{' '}
                <a
                  href="/products/کرم-آبرسان"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  کرم آبرسان
                </a>
                ،{' '}
                <a
                  href="/products/کرم-عسل"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  کرم عسل
                </a>
                ،{' '}
                <a
                  href="/products/کرم-زالو-حلزون"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  کرم زالو حلزون
                </a>
                ،{' '}
                <a
                  href="/products/ژل-تقویت-کننده-ابرو"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  ژل تقویت‌کننده ابرو
                </a>{' '}
                از محصولات این دسته‌بندی هستند.
              </p>
            </section>

            <section className="space-y-2">
              <h3 className="text-lg font-bold text-gray-800 sm:text-xl">
                محصولات بهداشتی و شوینده
              </h3>
              <p>
                برای نیازهای روزمره بهداشتی نیز می‌توانید محصولاتی مانند{' '}
                <a
                  href="/products/صابون-شغاری-زیتون"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  صابون شغاری زیتون
                </a>
                ،{' '}
                <a
                  href="/products/صابون-شغاری-قهوه-ای"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  صابون شغاری قهوه‌ای
                </a>
                ،{' '}
                <a
                  href="/products/مایع-ظرفشویی"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  مایع ظرفشویی
                </a>{' '}
                و{' '}
                <a
                  href="/products/مایع-دستشویی"
                  className="font-semibold text-emerald-700 underline-offset-4 transition-colors duration-200 hover:text-emerald-900 hover:underline"
                >
                  مایع دستشویی
                </a>{' '}
                را در فروشگاه دیجی سلامت بررسی و خریداری کنید.
              </p>
            </section>

            <section className="space-y-2">
              <h3 className="text-lg font-bold text-gray-800 sm:text-xl">
                خرید آنلاین محصولات متنوع از دیجی سلامت
              </h3>
              <p>
                در دیجی سلامت تلاش می‌کنیم مجموعه‌ای متنوع از محصولات غذایی،
                طبیعی، گیاهی، مراقبتی و بهداشتی را در یک فروشگاه اینترنتی در
                اختیار شما قرار دهیم. با مشاهده مشخصات و قیمت محصولات، می‌توانید
                گزینه موردنظر خود را انتخاب کرده و سفارش خود را به‌صورت آنلاین
                ثبت کنید.{' '}
                <strong className="font-bold text-gray-800">دیجی سلامت</strong>{' '}
                همراه شما برای انتخاب آگاهانه‌تر و ساختن سبک زندگی سالم‌تر است.
              </p>
            </section>
          </section>
        </div>
      )}
    </>
  )
})

/* =========================================================
   Page content
========================================================= */

function ProductsContent() {
  const { productsPreview, loading, error } = useProductsPreview()
  const { categories } = useCategories()

  const searchParams = useSearchParams()
  const router = useRouter()

  const isMobile = useIsMobile()

  const query = (searchParams.get('q') ?? '').trim()
  const categoryIdParam = searchParams.get('categoryId')
  const discountedParam = searchParams.get('discounted') === '1'

  const [sortBy, setSortBy] = useState<SortKey>('default')

  const [selectedCategoryIds, setSelectedCategoryIds] = useState<Set<number>>(
    () => new Set(),
  )

  const [minPrice, setMinPrice] = useState(PRICE_MIN)
  const [maxPrice, setMaxPrice] = useState(PRICE_MAX)

  const [appliedPrice, setAppliedPrice] = useState<PriceRange | null>(null)

  const [onlyDiscounted, setOnlyDiscounted] = useState(false)

  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [isSortOpen, setIsSortOpen] = useState(false)

  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE)
  const [isLoadingMore, setIsLoadingMore] = useState(false)

  const sentinelRef = useRef<HTMLDivElement | null>(null)
  const loadMoreTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const closeFilter = useCallback(() => {
    setIsFilterOpen(false)
  }, [])

  const closeSort = useCallback(() => {
    setIsSortOpen(false)
  }, [])

  /* =========================================================
     Sync URL → state
  ========================================================== */

  useEffect(() => {
    const id = categoryIdParam
      ? Number.parseInt(categoryIdParam, 10)
      : Number.NaN

    setSelectedCategoryIds(Number.isNaN(id) ? new Set() : new Set([id]))
  }, [categoryIdParam])

  // لینک‌هایی مثل /products?discounted=1 فیلتر تخفیف رو فعال می‌کنن
  useEffect(() => {
    setOnlyDiscounted(discountedParam)
  }, [discountedParam])

  /* =========================================================
     Reset infinite scroll
  ========================================================== */

  useEffect(() => {
    setVisibleCount(ITEMS_PER_PAGE)
    setIsLoadingMore(false)

    if (loadMoreTimeoutRef.current) {
      clearTimeout(loadMoreTimeoutRef.current)
      loadMoreTimeoutRef.current = null
    }
  }, [query, categoryIdParam, appliedPrice, sortBy, onlyDiscounted])

  // پاک کردن تایمر معلق موقع unmount
  useEffect(() => {
    return () => {
      if (loadMoreTimeoutRef.current) clearTimeout(loadMoreTimeoutRef.current)
    }
  }, [])

  /* =========================================================
     Filter + sort
  ========================================================== */

  const filteredProducts = useMemo(() => {
    const normalizedQuery = query.toLowerCase()

    const list = productsPreview.filter((product) => {
      if (
        selectedCategoryIds.size > 0 &&
        !selectedCategoryIds.has(product.categoryId)
      ) {
        return false
      }

      if (
        appliedPrice &&
        (product.price < appliedPrice.min || product.price > appliedPrice.max)
      ) {
        return false
      }

      if (onlyDiscounted && !isDiscounted(product)) {
        return false
      }

      if (
        normalizedQuery &&
        !product.title?.toLowerCase().includes(normalizedQuery)
      ) {
        return false
      }

      return true
    })

    if (sortBy === 'price-asc') {
      list.sort((a, b) => a.price - b.price)
    }

    if (sortBy === 'price-desc') {
      list.sort((a, b) => b.price - a.price)
    }

    return list
  }, [
    productsPreview,
    selectedCategoryIds,
    appliedPrice,
    onlyDiscounted,
    query,
    sortBy,
  ])

  /* =========================================================
     Visible products
  ========================================================== */

  const currentData = useMemo(
    () => filteredProducts.slice(0, visibleCount),
    [filteredProducts, visibleCount],
  )

  const hasMore = visibleCount < filteredProducts.length
  const hasResults = filteredProducts.length > 0

  /* =========================================================
   Infinite scroll
========================================================== */

  const loadMore = useCallback(() => {
    // گارد همزمانی: تا وقتی تایمر قبلی تموم نشده، لود جدید شروع نمی‌شه
    if (loadMoreTimeoutRef.current || !hasMore) return

    setIsLoadingMore(true)

    // دیتا همین الان کامل توی کلاینت هست؛ این مکث فقط برای تجربه‌ی
    // بصری (دیده شدن اسکلتون + جلوگیری از پاپ ناگهانی چند کارت) هست.
    // اگه بعداً API صفحه‌بندی‌شده اضافه شد، به‌جای setTimeout همینجا
    // fetch صفحه بعد صدا زده بشه.
    loadMoreTimeoutRef.current = setTimeout(() => {
      loadMoreTimeoutRef.current = null

      setVisibleCount((count) =>
        Math.min(count + ITEMS_PER_PAGE, filteredProducts.length),
      )
      setIsLoadingMore(false)
    }, LOAD_MORE_DELAY_MS)
  }, [hasMore, filteredProducts.length])

  useEffect(() => {
    // observer فقط وقتی وصل می‌شه که واقعاً بشه لود کرد.
    // با هر تغییر isLoadingMore / visibleCount / hasMore از نو ساخته می‌شه،
    // و چون observe() همیشه یک notification اولیه با وضعیت «فعلی» می‌فرسته،
    // اگه سنتینل بعد از اضافه شدن بچ هنوز داخل ناحیه باشه (بدون هیچ
    // transition جدیدی)، بچ بعدی خودکار لود می‌شه.
    if (loading || !hasResults || !hasMore || isLoadingMore) return

    const node = sentinelRef.current
    if (!node) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          loadMore()
        }
      },
      { rootMargin: '600px 0px' },
    )

    observer.observe(node)

    return () => {
      observer.disconnect()
    }
  }, [loading, hasResults, hasMore, isLoadingMore, visibleCount, loadMore])

  /* =========================================================
     Derived UI
  ========================================================== */

  const selectedCategories = useMemo(
    () => categories.filter((category) => selectedCategoryIds.has(category.id)),
    [categories, selectedCategoryIds],
  )

  const activeFilterCount =
    selectedCategoryIds.size + (appliedPrice ? 1 : 0) + (onlyDiscounted ? 1 : 0)

  const currentSortLabel =
    SORT_OPTIONS.find((option) => option.key === sortBy)?.label ?? ''

  const countText = `${fmt(filteredProducts.length)} کالا`

  const subtitle =
    loading || error
      ? '\u00A0'
      : query
        ? `نتایج جستجو برای «${query}» · ${countText}`
        : countText

  /* =========================================================
     URL
  ========================================================== */

  const updateUrl = useCallback(
    (mutate: (params: URLSearchParams) => void) => {
      const params = new URLSearchParams(searchParams.toString())

      mutate(params)

      const qs = params.toString()

      router.push(qs ? `/products?${qs}` : '/products')
    },
    [router, searchParams],
  )

  /* =========================================================
     Actions
  ========================================================== */

  const toggleCategory = useCallback((categoryId: number) => {
    setSelectedCategoryIds((prev) => {
      const next = new Set(prev)

      if (next.has(categoryId)) {
        next.delete(categoryId)
      } else {
        next.add(categoryId)
      }

      return next
    })
  }, [])

  // بدون startTransition تا چک‌باکس/چیپ فوراً آپدیت بشه (مثل toggleCategory).
  // URL هم با replace همگام می‌شه (بدون اضافه شدن به history) تا رفرش/اشتراک‌گذاری
  // لینک با وضعیت فیلتر هم‌خوان بمونه
  const toggleDiscounted = useCallback(() => {
    const next = !onlyDiscounted

    setOnlyDiscounted(next)

    const params = new URLSearchParams(searchParams.toString())

    if (next) {
      params.set('discounted', '1')
    } else {
      params.delete('discounted')
    }

    const qs = params.toString()

    router.replace(qs ? `/products?${qs}` : '/products', { scroll: false })
  }, [onlyDiscounted, router, searchParams])

  const openFilter = useCallback(() => {
    setMinPrice(appliedPrice?.min ?? PRICE_MIN)
    setMaxPrice(appliedPrice?.max ?? PRICE_MAX)
    setIsFilterOpen(true)
  }, [appliedPrice])

  const applyPrice = useCallback(() => {
    const low = Math.max(PRICE_MIN, Math.min(minPrice, maxPrice))

    const high = Math.min(PRICE_MAX, Math.max(minPrice, maxPrice))

    setMinPrice(low)
    setMaxPrice(high)

    // اول بسته شدن شیت (اولویت بالا)، فیلتر شدن لیست بعدش در پس‌زمینه؛
    // تا رندر سنگین لیست، شروع انیمیشن بستن رو عقب نندازه
    setIsFilterOpen(false)

    startTransition(() => {
      setAppliedPrice(
        low === PRICE_MIN && high === PRICE_MAX
          ? null
          : {
              min: low,
              max: high,
            },
      )
    })
  }, [minPrice, maxPrice])

  const clearPrice = useCallback(() => {
    setMinPrice(PRICE_MIN)
    setMaxPrice(PRICE_MAX)
    setAppliedPrice(null)
  }, [])

  const resetFilters = useCallback(() => {
    setIsFilterOpen(false)

    startTransition(() => {
      setSelectedCategoryIds(new Set())
      setOnlyDiscounted(false)
      clearPrice()
    })

    if (categoryIdParam || discountedParam) {
      updateUrl((params) => {
        params.delete('categoryId')
        params.delete('discounted')
      })
    }
  }, [categoryIdParam, discountedParam, clearPrice, updateUrl])

  const resetAll = useCallback(() => {
    setSelectedCategoryIds(new Set())
    setOnlyDiscounted(false)
    clearPrice()
    setIsFilterOpen(false)
    setIsSortOpen(false)

    router.push('/products')
  }, [clearPrice, router])

  const selectSort = useCallback((key: SortKey) => {
    setIsSortOpen(false)

    startTransition(() => {
      setSortBy(key)
    })
  }, [])

  /* =========================================================
     Empty state
  ========================================================== */

  const emptyContent = useMemo(() => {
    if (query) {
      return {
        message: `نتیجه‌ای برای جستجوی "${query}" یافت نشد`,
        suggestion: 'لطفاً عبارت دیگری را جستجو کنید یا فیلترها را حذف کنید.',
      }
    }

    if (selectedCategories.length > 0) {
      return {
        message: `محصولی در دسته ${selectedCategories
          .map((category) => category.name)
          .join(' و ')} یافت نشد`,
        suggestion:
          'لطفاً دسته‌بندی دیگری را انتخاب کنید یا فیلترها را حذف کنید.',
      }
    }

    if (appliedPrice) {
      return {
        message: `محصولی در بازه قیمتی ${fmt(
          appliedPrice.min,
        )} تا ${fmt(appliedPrice.max)} تومان یافت نشد`,
        suggestion:
          'لطفاً بازه قیمتی دیگری را انتخاب کنید یا فیلترها را حذف کنید.',
      }
    }

    if (onlyDiscounted) {
      return {
        message: 'محصول تخفیف‌خورده‌ای یافت نشد',
        suggestion: 'لطفاً فیلترها را تغییر دهید یا بعداً مراجعه کنید.',
      }
    }

    return {
      message: 'محصولی یافت نشد',
      suggestion: 'لطفاً فیلترهای دیگری را امتحان کنید یا بعداً مراجعه کنید.',
    }
  }, [query, selectedCategories, appliedPrice, onlyDiscounted])

  /* =========================================================
     Filter content
  ========================================================== */

  const renderFilters = useCallback(
    (showPriceActions: boolean) => (
      <>
        <FilterSection title="دسته‌بندی محصولات">
          <div className="space-y-1">
            {categories.map((category) => (
              <label
                key={category.id}
                className="flex cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 hover:bg-gray-50"
              >
                <div className="flex items-center gap-2">
                  <Image
                    src={category.iconPath}
                    alt=""
                    width={20}
                    height={20}
                  />

                  <span className="text-color-title-on-light text-sm font-bold">
                    {category.name}
                  </span>
                </div>

                <input
                  type="checkbox"
                  className="h-4 w-4 accent-black"
                  checked={selectedCategoryIds.has(category.id)}
                  onChange={() => toggleCategory(category.id)}
                />
              </label>
            ))}
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 hover:bg-gray-50">
            <span className="text-color-title-on-light text-sm font-bold">
              فقط محصولات تخفیف‌خورده
            </span>

            <input
              type="checkbox"
              className="h-4 w-4 accent-black"
              checked={onlyDiscounted}
              onChange={toggleDiscounted}
            />
          </label>
        </FilterSection>

        <FilterSection title="بازه قیمت">
          <div className="text-color-title-on-light space-y-4 px-1">
            <PriceRangeSlider
              min={PRICE_MIN}
              max={PRICE_MAX}
              minPrice={minPrice}
              maxPrice={maxPrice}
              onChange={(min, max) => {
                setMinPrice(min)
                setMaxPrice(max)
              }}
            />

            <p className="font-ray text-center text-xs text-gray-500">
              از {fmt(minPrice)} تا {fmt(maxPrice)} تومان
            </p>

            <div className="flex justify-between gap-2">
              <input
                type="number"
                inputMode="numeric"
                value={maxPrice}
                onChange={(event) => setMaxPrice(Number(event.target.value))}
                className="font-aria w-24 rounded-md bg-[#f2f2f2] px-2 pt-2 pb-1 text-center font-semibold"
              />

              <input
                type="number"
                inputMode="numeric"
                value={minPrice}
                onChange={(event) => setMinPrice(Number(event.target.value))}
                className="font-aria w-24 rounded-md bg-[#f2f2f2] px-2 pt-2 pb-1 text-center font-semibold"
              />
            </div>

            {showPriceActions && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={applyPrice}
                  className="flex-1 cursor-pointer rounded-md bg-black py-2 text-sm font-bold text-white"
                >
                  اعمال فیلتر
                </button>

                <button
                  type="button"
                  onClick={resetFilters}
                  className="flex-1 cursor-pointer rounded-md bg-gray-200 py-2 text-sm font-bold"
                >
                  حذف همه
                </button>
              </div>
            )}
          </div>
        </FilterSection>
      </>
    ),
    [
      categories,
      selectedCategoryIds,
      toggleCategory,
      onlyDiscounted,
      toggleDiscounted,
      minPrice,
      maxPrice,
      applyPrice,
      resetFilters,
    ],
  )

  /* =========================================================
     Render
  ========================================================== */

  return (
    <div className="sm:pb-10">
      <section className="container-wide pt-4 pb-6 sm:pt-6 lg:pt-8">
        {/* Heading */}
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-aria text-color-title-on-light text-xl font-extrabold sm:text-2xl xl:text-3xl">
              محصولات
            </h1>

            <p className="font-ray mt-1 truncate text-sm text-gray-500">
              {subtitle}
            </p>
          </div>

          <div className="hidden shrink-0 items-center gap-2 lg:flex">
            <span className="font-ray ml-1 text-sm text-gray-500">
              مرتب‌سازی:
            </span>

            {SORT_OPTIONS.map((option) => (
              <Chip
                key={option.key}
                size="sm"
                active={sortBy === option.key}
                onClick={() => selectSort(option.key)}
              >
                {option.label}
              </Chip>
            ))}
          </div>
        </div>

        {/* Mobile / Tablet toolbar */}
        <div className="sticky top-0 z-30 mt-4 border-b border-gray-100 bg-white lg:hidden">
          <div className="flex [scrollbar-width:none] items-center gap-2 overflow-x-auto py-2.5 [&::-webkit-scrollbar]:hidden">
            <Chip onClick={openFilter}>
              <Image src="/images/filter.svg" alt="" width={18} height={18} />
              فیلتر
              {activeFilterCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-black px-1 text-[11px] leading-none font-bold text-white">
                  {fmt(activeFilterCount)}
                </span>
              )}
            </Chip>

            <Chip
              active={sortBy !== 'default'}
              onClick={() => setIsSortOpen(true)}
            >
              <SortIcon />

              {sortBy === 'default' ? 'مرتب‌سازی' : currentSortLabel}
            </Chip>

            <Chip active={onlyDiscounted} onClick={toggleDiscounted}>
              تخفیف‌خورده‌ها
            </Chip>

            <span
              aria-hidden="true"
              className="mx-1 h-6 w-px shrink-0 bg-gray-200"
            />

            {categories.map((category) => (
              <Chip
                key={category.id}
                active={selectedCategoryIds.has(category.id)}
                onClick={() => toggleCategory(category.id)}
              >
                {category.name}
              </Chip>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="mt-6 flex gap-8 lg:gap-10">
          {/* Desktop sidebar */}
          <aside className="hidden w-72 shrink-0 lg:block">
            <div className="sticky top-6">
              <div className="mb-6 flex items-center">
                <Image src="/images/filter.svg" alt="" width={24} height={24} />

                <h2 className="font-aria text-color-title-on-light pr-2 text-[20px] font-bold">
                  فیلترها
                </h2>
              </div>

              {renderFilters(true)}
            </div>
          </aside>

          {/* Products */}
          <div className="min-w-0 flex-1">
            {/* Applied filters */}
            {(selectedCategories.length > 0 ||
              appliedPrice ||
              onlyDiscounted) && (
              <div
                className={`mb-4 flex flex-wrap items-center gap-2 ${
                  appliedPrice ? '' : 'max-lg:hidden'
                }`}
              >
                {selectedCategories.map((category) => (
                  <RemovableChip
                    key={category.id}
                    label={category.name}
                    onRemove={() => toggleCategory(category.id)}
                    className="max-lg:hidden"
                  />
                ))}

                {onlyDiscounted && (
                  <RemovableChip
                    label="تخفیف‌خورده"
                    onRemove={toggleDiscounted}
                    className="max-lg:hidden"
                  />
                )}

                {appliedPrice && (
                  <RemovableChip
                    label={`قیمت: ${fmt(appliedPrice.min)} تا ${fmt(
                      appliedPrice.max,
                    )} تومان`}
                    onRemove={clearPrice}
                  />
                )}

                <button
                  type="button"
                  onClick={resetFilters}
                  className="font-ray cursor-pointer px-1 text-xs font-medium text-red-600 hover:underline"
                >
                  حذف همه
                </button>
              </div>
            )}

            <LoadingBar loading={loading} error={error}>
              <ProductsGrid
                isMobile={isMobile}
                loading={loading}
                currentData={currentData}
                isLoadingMore={isLoadingMore}
                hasMore={hasMore}
                totalFilteredCount={filteredProducts.length}
                sentinelRef={sentinelRef}
                emptyMessage={emptyContent.message}
                emptySuggestion={emptyContent.suggestion}
                onReset={resetAll}
              />
            </LoadingBar>
          </div>
        </div>
      </section>

      {/* =====================================================
          FILTER SHEET
      ====================================================== */}

      <BottomSheet
        open={isFilterOpen}
        onClose={closeFilter}
        title="فیلترها"
        footer={
          <div className="flex gap-3">
            <button
              type="button"
              onClick={applyPrice}
              className="font-ray h-12 flex-1 cursor-pointer rounded-full bg-black text-sm font-bold text-white"
            >
              اعمال فیلتر
            </button>

            <button
              type="button"
              onClick={resetFilters}
              className="font-ray h-12 flex-1 cursor-pointer rounded-full bg-[#f2f2f2] text-sm font-bold text-black"
            >
              حذف همه
            </button>
          </div>
        }
      >
        {renderFilters(false)}
      </BottomSheet>

      {/* =====================================================
          SORT SHEET
      ====================================================== */}

      <BottomSheet open={isSortOpen} onClose={closeSort} title="مرتب‌سازی">
        <ul className="pb-4">
          {SORT_OPTIONS.map((option) => {
            const isSelected = sortBy === option.key

            return (
              <li key={option.key}>
                <button
                  type="button"
                  onClick={() => selectSort(option.key)}
                  className={`font-ray flex w-full cursor-pointer items-center justify-between border-b border-gray-100 py-4 text-[15px] ${
                    isSelected ? 'font-bold text-black' : 'text-gray-600'
                  }`}
                >
                  {option.label}

                  {isSelected && <CheckIcon />}
                </button>
              </li>
            )
          })}
        </ul>
      </BottomSheet>
    </div>
  )
}

/* =========================================================
   Page
========================================================= */

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ProductsContent />
    </Suspense>
  )
}
