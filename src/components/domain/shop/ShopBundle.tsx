'use client'

import { useCallback, useEffect, useId, useRef, useState } from 'react'
import type {
  KeyboardEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
  TouchEvent as ReactTouchEvent,
} from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import type {
  CollectionProductSummary,
  CollectionWithProducts,
} from '@/features/shop/shop.types'

export type BundleProduct = CollectionProductSummary

export type BundleCollection = CollectionWithProducts

interface ShopBundleProps {
  collections: BundleCollection[]
  onAddToCart?: (collection: BundleCollection) => void
}

function getProductImage(
  product: BundleProduct,
  fallbackImage: string,
): string | null {
  if (product.image && product.image.trim() !== '') return product.image
  if (fallbackImage && fallbackImage.trim() !== '') return fallbackImage
  return null
}

/** Final price of a product after applying its discount (if any). */
function getProductPrice(product: BundleProduct) {
  const price = Number(product.price) || 0
  const discountPercent = Number(product.discount) || 0

  // اگر discountedPrice ذخیره نشده باشد یا معتبر نباشد، از درصد تخفیف محصول محاسبه میشود.
  const computedDiscountedPrice =
    discountPercent > 0 && discountPercent <= 100
      ? Math.round(price * (1 - discountPercent / 100))
      : null

  const storedDiscountedPrice =
    product.discountedPrice != null &&
    product.discountedPrice >= 0 &&
    product.discountedPrice < price
      ? product.discountedPrice
      : null

  const discountedPrice = storedDiscountedPrice ?? computedDiscountedPrice

  const hasDiscount =
    discountedPrice != null && discountedPrice >= 0 && discountedPrice < price

  return {
    price,
    finalPrice: hasDiscount ? discountedPrice : price,
    oldPrice: hasDiscount ? price : null,
  }
}

const ChevronRight = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M9 6l6 6-6 6"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

const ChevronLeft = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M15 6l-6 6 6 6"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

const ShopBundle = ({ collections, onAddToCart }: ShopBundleProps) => {
  const [activeIndex, setActiveIndex] = useState(0)
  const reduceMotion = useReducedMotion()
  const dotRefs = useRef<(HTMLButtonElement | null)[]>([])
  const touchStart = useRef<{ x: number; y: number } | null>(null)
  const railRef = useRef<HTMLDivElement | null>(null)
  const dragState = useRef<{
    pointerId: number
    startX: number
    startScroll: number
    sign: number
    moved: boolean
  } | null>(null)
  const suppressClick = useRef(false)
  const [isDragging, setIsDragging] = useState(false)
  const panelId = useId()

  // اگر تعداد پکیج‌ها بعد از لود تغییر کرد، ایندکس را معتبر نگه می‌داریم.
  useEffect(() => {
    if (activeIndex > collections.length - 1) {
      setActiveIndex(0)
    }
  }, [activeIndex, collections.length])

  const goTo = useCallback(
    (index: number) => {
      if (collections.length === 0) return
      setActiveIndex((index + collections.length) % collections.length)
    },
    [collections.length],
  )

  const goPrev = useCallback(() => goTo(activeIndex - 1), [activeIndex, goTo])
  const goNext = useCallback(() => goTo(activeIndex + 1), [activeIndex, goTo])

  if (!collections.length) return null

  const current = collections[activeIndex] ?? collections[0]
  const bundleProducts = (current.products ?? [])
    .slice()
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((item) => item.product)

  // مجموع ارزش بازار محصولات (قیمت پیش از تخفیف)
  const productsTotalPrice = bundleProducts.reduce(
    (sum, item) => sum + (Number(item.price) || 0),
    0,
  )

  // مجموع قیمت نهایی محصولات (بعد از تخفیف هر محصول)
  const productsDiscountedTotalPrice = bundleProducts.reduce(
    (sum, item) => sum + getProductPrice(item).finalPrice,
    0,
  )

  // تخفیف و سود فقط از اختلاف قیمت اصلی و قیمت پس از تخفیف محصولات
  const savingsAmount = productsTotalPrice - productsDiscountedTotalPrice
  const hasBundleDiscount = savingsAmount > 0
  const discountPercent =
    hasBundleDiscount && productsTotalPrice > 0
      ? Math.max(1, Math.round((savingsAmount / productsTotalPrice) * 100))
      : 0

  const handleTabsKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    let nextIndex = activeIndex

    // در RTL حرکت با فلش چپ یعنی پکیج بعدی و فلش راست یعنی پکیج قبلی.
    if (event.key === 'ArrowLeft') nextIndex = activeIndex + 1
    else if (event.key === 'ArrowRight') nextIndex = activeIndex - 1
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = collections.length - 1
    else return

    event.preventDefault()
    const normalized = (nextIndex + collections.length) % collections.length
    goTo(normalized)
    dotRefs.current[normalized]?.focus()
  }

  const motionProps = reduceMotion
    ? { initial: false, animate: { opacity: 1, y: 0 }, exit: { opacity: 1 } }
    : {
        initial: { opacity: 0, y: 10 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -10 },
      }

  const handleTouchStart = (event: ReactTouchEvent<HTMLDivElement>) => {
    // کشیدن افقی روی ردیف محصولات باید همان اسکرول محصولات را حرکت دهد.
    if ((event.target as HTMLElement).closest('[data-product-rail]')) return

    const touch = event.touches[0]
    touchStart.current = { x: touch.clientX, y: touch.clientY }
  }

  const handleTouchEnd = (event: ReactTouchEvent<HTMLDivElement>) => {
    if (!touchStart.current) return

    const touch = event.changedTouches[0]
    const deltaX = touch.clientX - touchStart.current.x
    const deltaY = touch.clientY - touchStart.current.y
    touchStart.current = null

    if (Math.abs(deltaX) < 50 || Math.abs(deltaX) < Math.abs(deltaY) * 1.2) {
      return
    }

    // در RTL کشیدن به چپ یعنی پکیج بعدی.
    if (deltaX < 0) goNext()
    else goPrev()
  }

  // کشیدن با ماوس/پن روی ردیف محصولات (drag to scroll) برای دسکتاپ.
  const resetRailSnap = (rail: HTMLDivElement | null) => {
    if (!rail) return
    rail.style.scrollSnapType = ''
    rail.style.scrollBehavior = ''
  }

  const handleRailPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    // لمس با اسکرول نیتیو مرورگر کار می‌کند و نباید دستکاری شود.
    if (event.pointerType === 'touch') return

    const rail = railRef.current
    if (!rail || rail.scrollWidth <= rail.clientWidth + 1) return

    // جهت اسکرول افقی در حالت RTL بین مرورگرها متفاوت است؛ یک‌بار تشخیص می‌دهیم.
    const originalScroll = rail.scrollLeft
    rail.scrollLeft = -1
    const sign = rail.scrollLeft < 0 ? 1 : -1
    rail.scrollLeft = originalScroll

    suppressClick.current = false
    dragState.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScroll: rail.scrollLeft,
      sign,
      moved: false,
    }
  }

  const handleRailPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragState.current
    const rail = railRef.current
    if (!drag || !rail || drag.pointerId !== event.pointerId) return

    const deltaX = event.clientX - drag.startX

    if (!drag.moved) {
      if (Math.abs(deltaX) < 6) return
      drag.moved = true
      suppressClick.current = true
      setIsDragging(true)
      // غیرفعال کردن اسنپ و انیمیشن اسکرول تا درگ نرم و بدون پرش باشد.
      rail.style.scrollSnapType = 'none'
      rail.style.scrollBehavior = 'auto'
      try {
        rail.setPointerCapture(event.pointerId)
      } catch {
        // بعضی مرورگرها اجازه نمی‌دهند؛ بدون pointer capture هم کار می‌کند.
      }
    }

    event.preventDefault()
    rail.scrollLeft = drag.startScroll + drag.sign * deltaX
  }

  const endRailDrag = (event?: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragState.current
    const rail = railRef.current
    dragState.current = null
    if (!drag) return

    if (rail && event && rail.hasPointerCapture?.(event.pointerId)) {
      rail.releasePointerCapture(event.pointerId)
    }
    resetRailSnap(rail)
    setIsDragging(false)
  }

  // اگر کاربر درگ کرده باشد، کلیک روی کارت نباید صفحه محصول را باز کند.
  const handleRailClickCapture = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!suppressClick.current) return
    event.preventDefault()
    event.stopPropagation()
    suppressClick.current = false
  }

  return (
    <section
      dir="rtl"
      role="region"
      aria-roledescription="carousel"
      aria-label="پکیج‌های پیشنهادی"
      className="container mx-auto mt-12.5 flex w-full max-w-[1342px] flex-col items-center justify-center gap-6 px-4 sm:mt-20 sm:gap-6 xl:px-0"
    >
      {/* Frame 231 / Frame 108 - باکس اصلی پکیج */}
      <div className="w-full rounded-[20px] bg-[#F2F2F2] px-5 py-[22px] sm:rounded-[24px] sm:p-8 xl:min-h-[397px] xl:p-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            id={panelId}
            role="tabpanel"
            {...motionProps}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={() => {
              touchStart.current = null
            }}
            transition={
              reduceMotion
                ? { duration: 0 }
                : { duration: 0.28, ease: 'easeOut' }
            }
            className="flex w-full flex-col gap-[28px] xl:grid xl:grid-cols-[442px_minmax(0,1fr)] xl:grid-rows-[auto_auto] xl:items-center xl:gap-x-6 xl:gap-y-[10px]"
          >
            {/* mobile-header: بج تخفیف + عنوان + توضیحات */}
            <div className="flex min-w-0 flex-col items-start gap-3 text-right sm:gap-[14px] xl:col-start-1 xl:row-start-1">
              {hasBundleDiscount && (
                <span className="font-ray inline-flex h-[30px] items-center rounded-full bg-[#E11D48] px-[14px] text-[12px] leading-[19px] font-bold text-white shadow-sm sm:h-[31px]">
                  {discountPercent.toLocaleString('fa-IR')}٪ تخفیف پکیج
                </span>
              )}

              <Link
                href={`/collections/${current.slug}`}
                className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-4 focus-visible:ring-offset-[#F2F2F2]"
              >
                <h2 className="font-aria text-[22px] leading-[28px] font-bold text-black transition-opacity hover:opacity-70 sm:text-[32px] sm:leading-[42px] sm:font-extrabold xl:text-[36px] xl:leading-[47px]">
                  {current.name}
                </h2>
              </Link>

              {(current.description || current.subtitle) && (
                <p className="font-ray line-clamp-2 max-w-[448px] text-[12px] leading-[19px] font-medium text-[#555555] sm:text-[18px] sm:leading-[29px]">
                  {current.description || current.subtitle}
                </p>
              )}
            </div>

            {/* محصولات پکیج */}
            {bundleProducts.length > 0 && (
              <div className="flex flex-col gap-[14px] xl:contents">
                {/* راهنمای سوایپ - فقط موبایل/تبلت */}
                {bundleProducts.length > 1 && (
                  <div
                    aria-hidden="true"
                    className="flex items-center justify-between gap-3 xl:hidden"
                  >
                    <div className="flex items-center gap-1.5">
                      <p className="font-ray text-[13px] leading-[21px] font-bold text-black">
                        برای دیدن هر{' '}
                        {bundleProducts.length.toLocaleString('fa-IR')} محصول به
                        چپ بکشید
                      </p>
                      <svg
                        width="11"
                        height="15"
                        viewBox="0 0 11 15"
                        fill="none"
                        className="shrink-0"
                      >
                        <path
                          d="M5.5 0.5a3.4 3.4 0 0 0-3.4 3.4v3.6L0.6 9.2a1.4 1.4 0 0 0 0.5 2l0.4.2 2.6-1.6a1 1 0 0 1 1 0l2.3 1.4V13a1.5 1.5 0 0 0 3 0V3.9A3.44 3.44 0 0 0 5.5 0.5Z"
                          fill="#FFE200"
                        />
                      </svg>
                    </div>

                    <svg
                      width="17"
                      height="18"
                      viewBox="0 0 17 18"
                      fill="none"
                      className="shrink-0"
                    >
                      <path
                        d="M8.2 2.2v6.1a3.4 3.4 0 0 0-1.6-.4 3.3 3.3 0 0 0 0 6.6h4.7a3.5 3.5 0 0 0 3.5-3.5V8.6a1.6 1.6 0 0 0-3.2 0V6.2a1.5 1.5 0 0 0-3 0V3.6a1.4 1.4 0 0 0-2.8 0Z"
                        fill="currentColor"
                      />
                      <path
                        d="M2.4 1.1 1 2.5m0 0L2.4 3.9M1 2.5h3.2"
                        stroke="currentColor"
                        strokeWidth="1.1"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>
                )}

                <div
                  ref={railRef}
                  data-product-rail
                  onPointerDown={handleRailPointerDown}
                  onPointerMove={handleRailPointerMove}
                  onPointerUp={endRailDrag}
                  onPointerCancel={endRailDrag}
                  onLostPointerCapture={() => {
                    dragState.current = null
                    resetRailSnap(railRef.current)
                    setIsDragging(false)
                  }}
                  onClickCapture={handleRailClickCapture}
                  onDragStart={(event) => event.preventDefault()}
                  className={`-mx-1 flex w-[calc(100%+0.5rem)] snap-x snap-mandatory [scrollbar-width:none] items-stretch gap-[24px] overflow-x-auto overscroll-x-contain px-1 pt-1 pb-2 select-none sm:gap-[28px] xl:col-start-2 xl:row-span-2 xl:mx-0 xl:w-full xl:max-w-[775px] xl:shrink-0 xl:gap-[12px] xl:self-center xl:justify-self-end xl:px-0 xl:pt-0 xl:pb-2 [&::-webkit-scrollbar]:hidden ${
                    isDragging
                      ? 'cursor-grabbing'
                      : 'xl:cursor-grab xl:[&_a]:cursor-grab'
                  }`}
                  aria-label={`محصولات ${current.name}`}
                >
                  {bundleProducts.map((product, idx) => {
                    const { finalPrice, oldPrice } = getProductPrice(product)
                    const imageSrc = getProductImage(product, current.image)

                    return (
                      <div
                        key={product.id}
                        className="relative flex shrink-0 snap-start items-center"
                      >
                        {/* کارت محصول */}
                        <Link
                          href={`/products/${product.slug}`}
                          draggable={false}
                          aria-label={`مشاهده ${product.title}`}
                          className="group flex h-[298px] w-[221px] flex-col rounded-[18px] bg-white p-[8px] transition-all duration-300 outline-none hover:-translate-y-0.5 hover:shadow-lg focus-visible:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 focus-visible:ring-offset-[#F2F2F2]"
                        >
                          {/* تصویر محصول */}
                          <div className="relative h-[178px] w-full overflow-hidden rounded-[12px] bg-[#F2F2F2]">
                            {imageSrc ? (
                              <Image
                                src={imageSrc}
                                alt={product.title}
                                fill
                                sizes="205px"
                                className="object-cover transition-transform duration-500 group-hover:scale-105"
                              />
                            ) : (
                              <span className="flex h-full w-full items-center justify-center text-[11px] text-[#999999]">
                                بدون تصویر
                              </span>
                            )}

                            {oldPrice && (
                              <span className="font-ray absolute top-2 left-2 rounded-full bg-[#E11D48] px-2 py-0.5 text-[10px] leading-[16px] font-bold text-white">
                                تخفیف
                              </span>
                            )}
                          </div>

                          {/* باکس عنوان، توضیح کوتاه و قیمت */}
                          <div className="mt-[8px] flex h-[96px] w-full flex-col justify-between rounded-[12px] bg-[#F2F2F2] p-[14px]">
                            <div className="flex flex-col gap-[3px] text-right">
                              <h3 className="font-aria truncate text-[14px] leading-[18px] font-extrabold text-black">
                                {product.title}
                              </h3>
                              <p className="font-ray truncate text-[11px] leading-[18px] font-medium text-[#555555]">
                                {product.solution || product.description || ''}
                              </p>
                            </div>

                            <div className="flex items-end justify-between gap-2">
                              {oldPrice ? (
                                <span className="font-aria text-[14px] leading-[16px] font-medium text-[#555555] line-through">
                                  {oldPrice.toLocaleString('fa-IR')}
                                </span>
                              ) : (
                                <span />
                              )}

                              <div className="flex items-end gap-1">
                                <span className="font-aria text-[18px] leading-[20px] font-bold text-black">
                                  {finalPrice.toLocaleString('fa-IR')}
                                </span>
                                <span className="font-ray text-[10px] leading-[15px] font-normal text-[#555555]">
                                  تومان
                                </span>
                              </div>
                            </div>
                          </div>
                        </Link>

                        {/* آیکون + بین کارت‌ها */}
                        {idx < bundleProducts.length - 1 && (
                          <div
                            aria-hidden="true"
                            className="absolute top-[132px] left-[-28px] z-10 flex h-[32px] w-[32px] items-center justify-center rounded-full border border-[#EBEBEB] bg-white text-black shadow-sm sm:left-[-30px] xl:left-[-22px]"
                          >
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 16 16"
                              fill="none"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <path
                                d="M8 3.33334V12.6667M3.33334 8H12.6667"
                                stroke="currentColor"
                                strokeWidth="1.68"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* mobile-footer: قیمت + دکمه خرید */}
            <div className="flex flex-col gap-[11px] xl:col-start-1 xl:row-start-2 xl:mt-2 xl:flex-row xl:items-end xl:justify-between xl:gap-5 xl:border-t xl:border-black/[0.08] xl:pt-5">
              <div className="flex w-full items-end justify-between gap-3 xl:w-auto xl:flex-col xl:items-start xl:justify-start xl:gap-[10px]">
                {hasBundleDiscount && (
                  <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                    <span className="font-aria text-[16px] leading-[20px] font-medium text-[#555555] line-through sm:text-[24px] sm:leading-[30px] xl:text-[#7A7A7A]">
                      {productsTotalPrice.toLocaleString('fa-IR')}
                    </span>

                    <span className="font-ray hidden h-[28.6px] items-center rounded-full border-[0.8px] border-[#00BF42] bg-[#D5F1DD] px-3 py-1 text-[11px] leading-[19px] font-bold text-[#007926] sm:inline-flex sm:text-[12px]">
                      {savingsAmount.toLocaleString('fa-IR')} تومان سود
                    </span>
                  </div>
                )}

                <div className="flex shrink-0 items-center gap-1 sm:gap-[10px]">
                  <span className="font-aria text-[24px] leading-[31px] font-bold text-black sm:text-[36px] sm:leading-[47px] sm:font-extrabold">
                    {current.price.toLocaleString('fa-IR')}
                  </span>
                  <span className="font-ray text-[15px] leading-[26px] font-medium text-[#555555] sm:text-[18px] sm:leading-[29px]">
                    تومان
                  </span>
                </div>
              </div>

              <div className="w-full xl:w-auto">
                {onAddToCart ? (
                  <button
                    type="button"
                    onClick={() => onAddToCart(current)}
                    aria-label={`افزودن ${current.name} به سبد خرید`}
                    className="font-ray inline-flex h-[42px] w-full min-w-[149px] cursor-pointer items-center justify-center rounded-[71px] bg-black px-5 text-[14px] leading-[22px] font-bold text-white transition outline-none hover:bg-neutral-800 focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 focus-visible:ring-offset-[#F2F2F2] active:scale-[0.98] sm:h-[48px] sm:w-auto sm:text-[16px] sm:leading-[26px]"
                  >
                    افزودن به سبد خرید
                  </button>
                ) : (
                  <Link
                    href={`/collections/${current.slug}`}
                    aria-label={`مشاهده و خرید ${current.name}`}
                    className="font-ray inline-flex h-[42px] w-full min-w-[149px] cursor-pointer items-center justify-center rounded-[71px] bg-black px-5 text-[14px] leading-[22px] font-bold text-white transition outline-none hover:bg-neutral-800 focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 focus-visible:ring-offset-[#F2F2F2] active:scale-[0.98] sm:h-[48px] sm:w-auto sm:text-[16px] sm:leading-[26px]"
                  >
                    افزودن به سبد خرید
                  </Link>
                )}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        <p className="sr-only" aria-live="polite">
          پکیج {activeIndex + 1} از {collections.length}: {current.name}
        </p>
      </div>

      {/* ناوبری پکیج‌ها */}
      {collections.length > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            aria-label="پکیج قبلی"
            onClick={goPrev}
            className="hidden h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white text-black shadow-sm ring-1 ring-black/5 transition outline-none hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 active:scale-95 sm:flex"
          >
            <ChevronRight />
          </button>

          <div
            role="tablist"
            aria-orientation="horizontal"
            aria-label="انتخاب پکیج"
            onKeyDown={handleTabsKeyDown}
            className="flex items-center gap-1.5"
          >
            {collections.map((collection, idx) => {
              const isActive = idx === activeIndex
              return (
                <button
                  key={collection.id}
                  ref={(node) => {
                    dotRefs.current[idx] = node
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={panelId}
                  tabIndex={isActive ? 0 : -1}
                  aria-label={`پکیج ${idx + 1}: ${collection.name}`}
                  onClick={() => goTo(idx)}
                  className="group flex h-7 w-7 cursor-pointer items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2"
                >
                  <span
                    className={`block h-1.5 rounded-full transition-all duration-300 ${
                      isActive
                        ? 'w-6 bg-black'
                        : 'w-1.5 bg-[#C8C8C8] group-hover:bg-[#9A9A9A]'
                    }`}
                  />
                </button>
              )
            })}
          </div>

          <button
            type="button"
            aria-label="پکیج بعدی"
            onClick={goNext}
            className="hidden h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white text-black shadow-sm ring-1 ring-black/5 transition outline-none hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 active:scale-95 sm:flex"
          >
            <ChevronLeft />
          </button>
        </div>
      )}
    </section>
  )
}

export default ShopBundle
