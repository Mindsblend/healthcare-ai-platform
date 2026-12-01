'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { motion, AnimatePresence, MotionConfig } from 'framer-motion'
import { useCollectionBySlug } from '@/features/shop/hooks/collections/useCollectionBySlug'
import { useCart } from '@/features/shop/hooks/cart/useCart'
import LoadingBar from '@/components/layout/LoadingBar'
import CollectionCard from '@/components/layout/CollectionCard'

export default function CollectionDetailPage() {
  const params = useParams()
  const slug = params.slug as string

  const { collection, loading, error } = useCollectionBySlug(slug)
  const { addToCart, loading: cartLoading } = useCart()

  const [isAdding, setIsAdding] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [cartError, setCartError] = useState<string | null>(null)
  const [isSharing, setIsSharing] = useState(false)
  const [showShareSuccess, setShowShareSuccess] = useState(false)
  /* محصولاتی که در تلاش ناموفق قبلی به سبد رفته‌اند و نباید دوباره اضافه شوند */
  const [addedIds, setAddedIds] = useState<any[]>([])
  const errorTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    setAddedIds([])
    setCartError(null)
  }, [slug])

  useEffect(() => () => clearTimeout(errorTimer.current), [])

  const showError = (message: string) => {
    clearTimeout(errorTimer.current)
    setCartError(message)
    errorTimer.current = setTimeout(() => setCartError(null), 6000)
  }

  const products = collection?.products || []
  const productCount = products.length

  const totalPrice = useMemo(() => {
    return products.reduce(
      (sum: number, cp: any) => sum + (Number(cp.product?.price) || 0),
      0,
    )
  }, [products])

  const healthTags = useMemo(() => {
    const uniqueTags = Array.from(
      new Set(
        products
          .map((cp: any) => cp.product?.solution)
          .filter(Boolean) as string[],
      ),
    )
    return uniqueTags.slice(0, 4)
  }, [products])

  const handleAddAllToCart = async () => {
    if (!productCount || isAdding || cartLoading || showSuccess) return
    setIsAdding(true)
    clearTimeout(errorTimer.current)
    setCartError(null)

    const added = [...addedIds]

    try {
      for (const item of products) {
        if (added.includes(item.product.id)) continue
        await addToCart(item.product.id, 1)
        added.push(item.product.id)
        setAddedIds([...added])
      }
      setAddedIds([])
      setShowSuccess(true)
      setTimeout(() => setShowSuccess(false), 3000)
    } catch (err) {
      console.error('Failed to add collection to cart:', err)
      showError(
        added.length > 0
          ? `${added.length.toLocaleString('fa-IR')} محصول از ${productCount.toLocaleString('fa-IR')} به سبد اضافه شد. برای افزودن بقیه دوباره تلاش کنید.`
          : 'محصولات به سبد اضافه نشدند. لطفاً دوباره تلاش کنید.',
      )
    } finally {
      setIsAdding(false)
    }
  }

  const handleShare = async () => {
    if (isSharing || showShareSuccess) return
    setIsSharing(true)

    try {
      if (navigator.share) {
        await navigator.share({
          title: collection?.name || 'مجموعه سلامت',
          text: collection?.subtitle || collection?.description || '',
          url: window.location.href,
        })
      } else {
        await navigator.clipboard.writeText(window.location.href)
        setShowShareSuccess(true)
        setTimeout(() => setShowShareSuccess(false), 2200)
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        console.error('Failed to share link:', err)
        showError('کپی لینک ناموفق بود. آدرس را از نوار مرورگر کپی کنید.')
      }
    } finally {
      setIsSharing(false)
    }
  }

  /* ================= Loading Skeleton ================= */
  if (loading) {
    return (
      <LoadingBar loading={true} loadingText="در حال بارگذاری مجموعه...">
        <div className="min-h-screen bg-white">
          <div className="h-[52vh] min-h-[400px] w-full animate-pulse bg-neutral-200 md:h-[62vh]" />
          <div className="border-b border-neutral-100 bg-white py-4">
            <div className="container mx-auto flex items-center justify-between px-4">
              <div className="h-10 w-28 animate-pulse rounded-full bg-neutral-200" />
              <div className="hidden gap-8 sm:flex">
                <div className="h-10 w-24 animate-pulse rounded-lg bg-neutral-200" />
                <div className="h-10 w-32 animate-pulse rounded-lg bg-neutral-200" />
              </div>
              <div className="h-11 w-40 animate-pulse rounded-full bg-neutral-200" />
            </div>
          </div>
          <div className="container mx-auto px-4 py-14">
            <div className="mb-8 space-y-2">
              <div className="h-8 w-48 animate-pulse rounded-lg bg-neutral-200" />
              <div className="h-4 w-72 animate-pulse rounded-lg bg-neutral-100" />
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-96 animate-pulse rounded-2xl bg-neutral-100"
                />
              ))}
            </div>
          </div>
        </div>
      </LoadingBar>
    )
  }

  /* ================= Error / Not Found ================= */
  if (error || !collection) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center bg-white px-4 py-20">
        <div className="max-w-md text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-500">
            <svg
              className="h-8 w-8"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
              />
            </svg>
          </div>
          <h1 className="font-aria text-xl font-bold text-neutral-900">
            مجموعه مورد نظر پیدا نشد
          </h1>
          <p className="font-ray mt-2 text-sm leading-relaxed text-neutral-500">
            {error || 'ممکن است این مجموعه حذف شده یا آدرس آن تغییر کرده باشد.'}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {error && (
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="h-11 cursor-pointer rounded-full border border-neutral-300 px-7 text-sm font-medium text-neutral-900 transition hover:border-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500"
              >
                تلاش دوباره
              </button>
            )}
            <Link
              href="/products"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-neutral-950 px-7 text-sm font-medium text-white transition hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500"
            >
              بازگشت به فروشگاه
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const isActionDisabled =
    isAdding || cartLoading || showSuccess || productCount === 0

  const remainingCount = productCount - addedIds.length
  const busyLabel = isAdding
    ? `در حال افزودن ${Math.min(addedIds.length + 1, productCount).toLocaleString('fa-IR')} از ${productCount.toLocaleString('fa-IR')}`
    : 'در حال به‌روزرسانی سبد...'
  const remainingLabel = `افزودن ${remainingCount.toLocaleString('fa-IR')} محصول باقی‌مانده`

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-white pb-16 sm:pb-0">
        {/* ================= Hero Section ================= */}
        <section className="relative flex min-h-[460px] w-full flex-col justify-between overflow-hidden bg-neutral-950 sm:min-h-[540px] md:min-h-[62vh]">
          <motion.div
            initial={{ scale: 1.06 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0"
          >
            <Image
              src={collection.image || '/images/placeholder.png'}
              alt={collection.name}
              fill
              className="object-cover"
              priority
              sizes="100vw"
            />
          </motion.div>

          {/* Layered gradients for strong text contrast */}
          <div className="pointer-events-none absolute inset-0 bg-linear-to-b from-black/50 via-black/20 to-black/85" />
          <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/70 via-transparent to-transparent" />

          {/* Top Bar: Breadcrumb + Mobile Share */}
          <div className="relative z-10 container mx-auto flex items-center justify-between px-4 pt-6 sm:pt-8">
            <nav
              aria-label="مسیر صفحه"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/30 px-3.5 py-1.5 text-xs text-white/85 backdrop-blur-md"
            >
              <Link
                href="/products"
                className="transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500"
              >
                فروشگاه
              </Link>
              <span className="text-white/40">/</span>
              <span
                aria-current="page"
                className="max-w-[160px] truncate text-white sm:max-w-xs"
              >
                {collection.name}
              </span>
            </nav>

            {/* Mobile quick share button */}
            <button
              onClick={handleShare}
              disabled={isSharing}
              aria-label="اشتراک‌گذاری مجموعه"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/30 text-white backdrop-blur-md transition hover:bg-black/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 sm:hidden"
            >
              {showShareSuccess ? (
                <svg
                  className="h-4 w-4 text-emerald-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              ) : (
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.6}
                    d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
                  />
                </svg>
              )}
            </button>
          </div>

          {/* Hero Main Content */}
          <div className="relative z-10 container mx-auto px-4 pt-16 pb-10 sm:pb-14 md:pb-16">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="max-w-3xl"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-neutral-900">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  مجموعه سلامت
                </span>
                <span className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-md">
                  شامل {productCount.toLocaleString('fa-IR')} محصول
                </span>
              </div>

              <h1 className="font-aria mt-4 text-3xl leading-tight font-bold text-white sm:text-4xl md:text-5xl lg:text-6xl">
                {collection.name}
              </h1>

              {collection.subtitle && (
                <p className="font-ray mt-3 text-base font-medium text-white/90 sm:text-lg">
                  {collection.subtitle}
                </p>
              )}

              {collection.description && (
                <p className="font-ray mt-3 max-w-2xl text-sm leading-7 text-white/75 sm:text-base">
                  {collection.description}
                </p>
              )}

              {/* Health Benefit Pills */}
              {healthTags.length > 0 && (
                <div className="mt-6 flex flex-wrap items-center gap-2">
                  {healthTags.map((tag) => (
                    <span
                      key={tag}
                      className="font-ray inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs text-white/95 backdrop-blur-md"
                    >
                      <svg
                        className="h-3.5 w-3.5 text-emerald-300"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </motion.div>
          </div>
        </section>

        {/* ================= Sticky Action & Stats Bar (Desktop / Tablet) ================= */}
        <div className="sticky top-0 z-20 hidden border-b border-neutral-200/80 bg-white/90 backdrop-blur-md sm:block">
          <div className="container mx-auto px-4">
            <div
              id="collection-stats-bar"
              className="flex items-center justify-between gap-4 py-3.5"
            >
              {/* Right Side: Summary Stats */}
              <div className="flex items-center gap-6 lg:gap-8">
                <div className="flex flex-col">
                  <span className="font-ray text-[11px] text-neutral-500">
                    تعداد محصولات
                  </span>
                  <span className="font-aria text-base font-bold text-neutral-950">
                    {productCount.toLocaleString('fa-IR')} محصول
                  </span>
                </div>

                <div className="h-8 w-px bg-neutral-200" />

                <div className="flex flex-col">
                  <span className="font-ray text-[11px] text-neutral-500">
                    مجموع قیمت پکیج
                  </span>
                  <span className="font-aria text-base font-bold text-neutral-950">
                    {totalPrice.toLocaleString('fa-IR')}{' '}
                    <span className="text-xs font-normal text-neutral-500">
                      تومان
                    </span>
                  </span>
                </div>

                {healthTags.length > 0 && (
                  <>
                    <div className="hidden h-8 w-px bg-neutral-200 lg:block" />
                    <div className="hidden max-w-xs flex-col lg:flex">
                      <span className="font-ray text-[11px] text-neutral-500">
                        فواید کلیدی
                      </span>
                      <span className="font-ray truncate text-sm font-medium text-neutral-800">
                        {healthTags.slice(0, 3).join(' • ')}
                      </span>
                    </div>
                  </>
                )}
              </div>

              {/* Left Side: Share + Add All CTA */}
              <div className="flex items-center gap-3">
                <button
                  onClick={handleShare}
                  disabled={isSharing || showShareSuccess}
                  className="flex h-11 cursor-pointer items-center gap-2 rounded-full border border-neutral-200 bg-white px-4 text-sm font-medium text-neutral-800 transition hover:border-neutral-300 hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500"
                  aria-label="اشتراک‌گذاری"
                >
                  <AnimatePresence mode="wait">
                    {showShareSuccess ? (
                      <motion.span
                        key="success"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        className="flex items-center gap-1.5 text-emerald-600"
                      >
                        <svg
                          className="h-4 w-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                        لینک کپی شد
                      </motion.span>
                    ) : (
                      <motion.span
                        key="default"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        className="flex items-center gap-1.5"
                      >
                        <svg
                          className="h-4 w-4 text-neutral-600"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1.6}
                            d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
                          />
                        </svg>
                        اشتراک‌گذاری
                      </motion.span>
                    )}
                  </AnimatePresence>
                </button>

                <button
                  onClick={handleAddAllToCart}
                  disabled={isActionDisabled}
                  className={`flex h-11 min-w-[200px] cursor-pointer items-center justify-center rounded-full px-6 text-sm font-medium text-white shadow-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 active:scale-[0.98] ${
                    showSuccess
                      ? 'bg-emerald-600 hover:bg-emerald-600'
                      : 'bg-neutral-950 hover:bg-neutral-800'
                  } ${
                    isAdding || cartLoading || productCount === 0
                      ? 'cursor-not-allowed opacity-65'
                      : ''
                  }`}
                >
                  <AnimatePresence mode="wait">
                    {showSuccess ? (
                      <motion.span
                        key="success"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        className="flex items-center gap-2"
                      >
                        <svg
                          className="h-4 w-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                        به سبد خرید افزوده شد
                      </motion.span>
                    ) : isAdding || cartLoading ? (
                      <motion.span
                        key="loading"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex items-center gap-2"
                      >
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        {busyLabel}
                      </motion.span>
                    ) : (
                      <motion.span
                        key="default"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        className="flex items-center gap-2"
                      >
                        <svg
                          className="h-4 w-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1.8}
                            d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                          />
                        </svg>
                        {addedIds.length > 0
                          ? remainingLabel
                          : `افزودن همه (${productCount.toLocaleString('fa-IR')})`}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ================= Products Grid ================= */}
        <section className="container mx-auto px-4 py-6 md:py-10">
          <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-aria mt-1.5 text-2xl font-bold text-neutral-950 sm:text-3xl">
                محصولات این مجموعه
              </h2>
              <p className="font-ray mt-1.5 text-sm text-neutral-500">
                ترکیبی هماهنگ از محصولات منتخب برای ارتقای کیفیت سلامت روزانه
                شما
              </p>
            </div>

            <div className="inline-flex w-fit items-center gap-2 rounded-full bg-neutral-100 px-3.5 py-1.5 text-xs font-medium text-neutral-700">
              <span>
                {productCount.toLocaleString('fa-IR')} محصول در این بسته
              </span>
            </div>
          </div>

          {productCount > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
              {products.map((cp: any, index: number) => {
                const productAsCollection = {
                  id: cp.product.id,
                  name: cp.product.title,
                  slug: cp.product.slug,
                  subtitle: cp.product.solution || null,
                  description: cp.product.description || '',
                  image: cp.product.image || '/images/placeholder.png',
                  price: cp.product.price,
                }

                return (
                  <motion.div
                    key={cp.product.id}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-40px' }}
                    transition={{
                      duration: 0.4,
                      delay: Math.min(index, 7) * 0.06,
                    }}
                  >
                    <CollectionCard
                      collection={productAsCollection}
                      hasDiscount={false}
                    />
                  </motion.div>
                )
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-neutral-200 bg-neutral-50/60 px-6 py-16 text-center">
              <p className="font-ray text-sm text-neutral-500">
                در حال حاضر محصولی در این مجموعه ثبت نشده است.
              </p>
            </div>
          )}
        </section>

        {/* ================= Why This Collection Section ================= */}
        <section className="border-y border-neutral-100 bg-neutral-50/80 py-10">
          <div className="container mx-auto px-4">
            <div className="mx-auto max-w-2xl text-center">
              <span className="font-aria inline-block rounded-full bg-neutral-200/70 px-3.5 py-1 text-[11px] font-semibold text-neutral-700">
                چرا این مجموعه؟
              </span>
              <h2 className="font-aria mt-4 text-2xl font-bold text-neutral-950 sm:text-3xl md:text-4xl">
                سلامتی یکپارچه و هدفمند
              </h2>
              <p className="font-ray mt-4 text-sm leading-7 text-neutral-600 sm:text-base">
                این مجموعه با دقت از میان محصولات برتر انتخاب شده تا به شما کمک
                کند به شکل هماهنگ به اهداف سلامتی خود برسید. هر محصول مکمل دیگری
                است.
              </p>
            </div>

            <div className="mx-auto mt-12 grid max-w-5xl grid-cols-1 gap-5 md:mt-14 md:grid-cols-3 md:gap-6">
              {/* Benefit 1 */}
              <div className="group rounded-2xl border border-neutral-200/70 bg-white p-7 transition duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-black/5">
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-neutral-950 text-white transition group-hover:scale-105">
                  <svg
                    className="h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
                    />
                  </svg>
                </div>
                <h3 className="font-aria text-lg font-bold text-neutral-950">
                  تنوع هدفمند
                </h3>
                <p className="font-ray mt-2.5 text-sm leading-7 text-neutral-600">
                  ترکیبی حساب‌شده از محصولات که جنبه‌های مختلف سلامت روزمره شما
                  را در کنار هم پوشش می‌دهند.
                </p>
              </div>

              {/* Benefit 2 */}
              <div className="group rounded-2xl border border-neutral-200/70 bg-white p-7 transition duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-black/5">
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-neutral-950 text-white transition group-hover:scale-105">
                  <svg
                    className="h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
                <h3 className="font-aria text-lg font-bold text-neutral-950">
                  خرید یکپارچه و هوشمند
                </h3>
                <p className="font-ray mt-2.5 text-sm leading-7 text-neutral-600">
                  به‌جای جستجو و انتخاب پراکنده، تمام محصولات مکمل مورد نیازتان
                  را یکجا و با یک کلیک تهیه کنید.
                </p>
              </div>

              {/* Benefit 3 */}
              <div className="group rounded-2xl border border-neutral-200/70 bg-white p-7 transition duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-black/5">
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-neutral-950 text-white transition group-hover:scale-105">
                  <svg
                    className="h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                    />
                  </svg>
                </div>
                <h3 className="font-aria text-lg font-bold text-neutral-950">
                  مبتنی بر تجربه و داده
                </h3>
                <p className="font-ray mt-2.5 text-sm leading-7 text-neutral-600">
                  چینش این مجموعه بر اساس داده‌های سلامت و بازخورد واقعی کاربران
                  طراحی و بهینه‌سازی شده است.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ================= Bottom Back to products CTA ================= */}
        <div className="container mx-auto px-4 py-12 text-center">
          <Link
            href="/products"
            className="inline-flex h-12 items-center justify-center gap-2.5 rounded-full border border-neutral-300 bg-white px-7 text-sm font-medium text-neutral-900 transition hover:border-neutral-950 hover:bg-neutral-950 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500"
          >
            <svg
              className="h-4 w-4 rotate-180"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.8}
                d="M17 8l4 4m0 0l-4 4m4-4H3"
              />
            </svg>
            مشاهده سایر مجموعه‌ها و محصولات
          </Link>
        </div>

        {/* Floating Error Toast */}
        <AnimatePresence>
          {cartError && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              className="fixed inset-x-4 bottom-24 z-40 mx-auto max-w-md sm:bottom-6"
            >
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700 shadow-lg shadow-black/10"
              >
                <svg
                  className="h-5 w-5 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.8}
                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <span className="flex-1">{cartError}</span>
                <button
                  type="button"
                  onClick={() => setCartError(null)}
                  aria-label="بستن پیام"
                  className="-m-2 shrink-0 cursor-pointer p-2 text-lg leading-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500"
                >
                  ×
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ================= Mobile Sticky Bottom Purchase Bar ================= */}
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-white/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(0,0,0,0.06)] backdrop-blur-md sm:hidden">
          <div className="flex items-center justify-between gap-3">
            <div className="flex shrink-0 flex-col">
              <span className="font-ray text-[11px] text-neutral-500">
                مجموع ({productCount.toLocaleString('fa-IR')} محصول)
              </span>
              <span className="font-aria text-base font-bold text-neutral-950">
                {totalPrice.toLocaleString('fa-IR')}{' '}
                <span className="text-xs font-normal text-neutral-500">
                  تومان
                </span>
              </span>
            </div>

            <button
              onClick={handleAddAllToCart}
              disabled={isActionDisabled}
              className={`flex h-11 max-w-[220px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-full px-3 text-sm font-medium text-white transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 active:scale-[0.98] ${
                showSuccess
                  ? 'bg-emerald-600'
                  : 'bg-neutral-950 hover:bg-neutral-800'
              } ${
                isAdding || cartLoading || productCount === 0
                  ? 'cursor-not-allowed opacity-65'
                  : ''
              }`}
            >
              {(isAdding || cartLoading) && !showSuccess && (
                <span
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-white/30 border-t-white"
                />
              )}
              <span aria-live="polite" className="truncate">
                {showSuccess
                  ? 'افزوده شد!'
                  : isAdding || cartLoading
                    ? busyLabel
                    : addedIds.length > 0
                      ? `افزودن ${remainingCount.toLocaleString('fa-IR')} مورد باقی‌مانده`
                      : 'افزودن همه به سبد'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </MotionConfig>
  )
}
