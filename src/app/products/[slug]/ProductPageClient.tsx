'use client'

import Image from 'next/image'
import dynamic from 'next/dynamic'
import { memo, useCallback, useEffect, useMemo, useState } from 'react'

import LoadingBar from '@/components/layout/LoadingBar'
import Questions from '@/components/ui/Questions'
import ProductReviewSection from '@/components/domain/shop/product/ProductReviewSection'

import { useCart } from '@/features/shop/hooks/cart/useCart'
import { useProductBySlug } from '@/features/shop/hooks/products/useProductBySlug'
import { useProductsByCategoryId } from '@/features/shop/hooks/products/useProductsByCategoryId'
import { resolveProductPricing } from '@/features/shop/productDisplay'

import {
  GainType,
  GetProductBySlugResponse,
  IconType,
  ProductSummary,
} from '@/features/shop/shop.types'

import type { InitialSession } from './page'

const ProductSwiper = dynamic(
  () => import('@/components/layout/ProductSwiper'),
  {
    loading: () => (
      <div
        className="flex min-h-[280px] items-center justify-center"
        aria-label="در حال بارگذاری محصولات مشابه"
        role="status"
      >
        <span className="text-sm text-gray-500">در حال بارگذاری...</span>
      </div>
    ),
  },
)

/* =========================================================
   Product Image
========================================================= */

const ProductImage = memo(function ProductImage({
  src,
  alt,
  categoryIcon,
  mobile = false,
  priority = false,
}: {
  src?: string | null
  alt: string
  categoryIcon: string
  mobile?: boolean
  priority?: boolean
}) {
  const hasImage = Boolean(src?.trim())

  const wrapperClass = mobile
    ? 'bg-page relative aspect-square w-full overflow-hidden rounded-[35px]'
    : 'bg-page relative aspect-square w-full overflow-hidden rounded-[25px]'

  if (!hasImage) {
    return (
      <div className={wrapperClass}>
        <div className="bg-page absolute top-4.25 right-4.25 z-10 flex items-center justify-center rounded-full p-2.25">
          <Image
            src={categoryIcon}
            alt=""
            width={mobile ? 30 : 20}
            height={mobile ? 30 : 20}
            aria-hidden="true"
          />
        </div>

        <div className="flex h-full w-full items-center justify-center">
          <span className="text-sm text-gray-400">بدون تصویر</span>
        </div>
      </div>
    )
  }

  return (
    <div className={wrapperClass}>
      <Image
        src={src!}
        alt={alt}
        fill
        priority={priority}
        fetchPriority={priority ? 'high' : 'auto'}
        sizes={
          mobile
            ? '(max-width: 639px) calc(100vw - 3rem), 100vw'
            : '(min-width: 1024px) 384px, 50vw'
        }
        className="object-contain"
      />
    </div>
  )
})

/* =========================================================
   Product Icons
========================================================= */

const ProductIcons = memo(function ProductIcons({
  icons,
  mobile = false,
}: {
  icons?: IconType[]
  mobile?: boolean
}) {
  if (!icons?.length) return null

  return (
    <div
      className={
        mobile
          ? 'flex flex-wrap items-center gap-x-3 gap-y-2'
          : 'mt-3 flex flex-wrap items-center gap-x-3 gap-y-2'
      }
    >
      {icons.map(({ id, title, iconPath }) => (
        <div key={id} className="flex items-center gap-1">
          {iconPath?.trim() ? (
            <Image
              src={iconPath}
              alt=""
              width={13}
              height={13}
              aria-hidden="true"
            />
          ) : null}

          <span
            className={
              mobile
                ? 'font-ray text-color-title-on-light text-xs font-medium sm:text-sm'
                : 'font-ray text-color-title-on-light text-xs font-medium xl:text-base'
            }
          >
            {title}
          </span>
        </div>
      ))}
    </div>
  )
})

/* =========================================================
   Product Gains
========================================================= */

const ProductGains = memo(function ProductGains({
  gains,
  mobile = false,
}: {
  gains?: GainType[]
  mobile?: boolean
}) {
  if (!gains?.length) return null

  return (
    <div
      className={mobile ? 'flex flex-col gap-3' : 'mt-5 flex flex-col gap-5'}
    >
      {gains.map(({ id, title, ingredient, description }) => (
        <div
          key={id}
          className={
            mobile ? 'flex items-start gap-1.5' : 'flex items-center gap-1.5'
          }
        >
          <Image
            src="/images/add_circle.svg"
            alt=""
            width={19}
            height={19}
            aria-hidden="true"
          />

          <p
            className={
              mobile
                ? 'font-ray text-color-title-on-light text-sm leading-6 font-medium'
                : 'font-ray text-color-title-on-light text-sm font-medium xl:text-base'
            }
          >
            <span className="font-extrabold">{title}: </span> {ingredient}
            {' — '}
            {description}
          </p>
        </div>
      ))}
    </div>
  )
})

/* =========================================================
   Seller Information
========================================================= */

const SellerInfo = memo(function SellerInfo() {
  return (
    <div className="w-full rounded-md bg-[#F2F2F2] px-3.75 py-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#D9D9D9] p-2.5">
            <Image
              src="/images/usermd.svg"
              width={18}
              height={18}
              alt=""
              aria-hidden="true"
            />
          </div>

          <div>
            <h3 className="font-ray text-sm font-extrabold text-black">
              روش و هزینه ارسال
            </h3>

            <div className="flex items-center gap-1.25">
              <Image
                src="/images/check-shield.svg"
                alt=""
                width={13}
                height={13}
                aria-hidden="true"
              />

              <p className="mt-1.25 text-xs font-medium text-black">
                توسط سایت
              </p>
            </div>
          </div>
        </div>

        <Image
          src="/images/chevron-left.svg"
          alt=""
          width={20}
          height={20}
          aria-hidden="true"
        />
      </div>

      <hr className="my-3.75 border border-[#D9D9D9]" />

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#D9D9D9] p-2.5">
            <Image
              src="/images/truck.svg"
              width={18}
              height={18}
              alt=""
              aria-hidden="true"
            />
          </div>

          <div>
            <h3 className="font-ray text-sm font-extrabold text-black">
              شرایط و قوانین ارسال رایگان
            </h3>

            <div className="flex items-center gap-1.25">
              <Image
                src="/images/light-bulb.svg"
                alt=""
                width={13}
                height={13}
                aria-hidden="true"
              />

              <p className="mt-1.25 text-xs font-medium text-black">قوانین</p>
            </div>
          </div>
        </div>

        <Image
          src="/images/chevron-left.svg"
          alt=""
          width={20}
          height={20}
          aria-hidden="true"
        />
      </div>

      <hr className="my-3.75 border border-[#D9D9D9]" />

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#D9D9D9] p-2.5">
            <Image
              src="/images/message-exclamation.svg"
              width={18}
              height={18}
              alt=""
              aria-hidden="true"
            />
          </div>

          <div>
            <h3 className="font-ray text-sm font-extrabold text-black">
              روش و هزینه ارسال
            </h3>

            <div className="flex items-center gap-1.25">
              <Image
                src="/images/siren.svg"
                alt=""
                width={13}
                height={13}
                aria-hidden="true"
              />

              <p className="mt-1.25 text-xs font-medium text-black">
                توسط سایت
              </p>
            </div>
          </div>
        </div>

        <Image
          src="/images/chevron-left.svg"
          alt=""
          width={20}
          height={20}
          aria-hidden="true"
        />
      </div>
    </div>
  )
})

/* =========================================================
   Add To Cart
========================================================= */

const AddToCartButton = memo(function AddToCartButton({
  productTitle,
  isAdding,
  onClick,
  mobile = false,
}: {
  productTitle: string
  isAdding: boolean
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void
  mobile?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isAdding}
      aria-label={`افزودن ${productTitle} به سبد خرید`}
      className={
        mobile
          ? 'text-color-title-on-dark font-ray flex h-11 w-37.5 shrink-0 cursor-pointer items-center justify-center rounded-[5px] bg-black px-5 text-sm font-medium transition-colors hover:bg-gray-800 disabled:cursor-wait disabled:opacity-70'
          : 'text-color-title-on-dark font-ray flex h-10 w-45 shrink-0 cursor-pointer items-center justify-center gap-3 rounded-full bg-black px-4 text-sm font-medium whitespace-nowrap transition-colors hover:bg-gray-800 disabled:cursor-wait disabled:opacity-70 2xl:h-12 2xl:text-base'
      }
    >
      {isAdding ? 'در حال افزودن...' : 'افزودن به سبد خرید'}
    </button>
  )
})

/* =========================================================
   Product Price
========================================================= */

const ProductPrice = memo(function ProductPrice({
  price,
  discount,
  discountedPrice,
  mobile = false,
}: {
  price: number
  discount?: number | null
  discountedPrice?: number | null
  mobile?: boolean
}) {
  const { hasDiscount, finalPrice } = resolveProductPricing({
    price,
    discount,
    discountedPrice,
  })

  const formattedPrice = (value: number) => value.toLocaleString('fa-IR')

  return (
    <div
      className={`font-ray text-color-title-on-light flex ${
        mobile
          ? 'shrink-0 flex-col items-end gap-1'
          : 'flex-col items-start gap-1'
      }`}
      aria-label={`${formattedPrice(finalPrice)} تومان`}
    >
      <div className="flex flex-wrap items-center gap-0.5 self-end">
        <span
          className={
            mobile
              ? 'text-lg font-extrabold'
              : 'text-lg font-extrabold 2xl:text-base'
          }
        >
          {formattedPrice(finalPrice)}
        </span>

        <Image
          src="/images/toman.svg"
          width={mobile ? 22 : 25}
          height={mobile ? 22 : 25}
          className="pr-1"
          alt=""
          aria-hidden="true"
        />
      </div>
      {hasDiscount && (
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400 line-through">
            {formattedPrice(price)}
          </span>

          <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-600">
            {formattedPrice(discount!)}٪
          </span>
        </div>
      )}
    </div>
  )
})

/* =========================================================
   Product Page
========================================================= */

export default function ProductPageClient({
  slug,
  initialProduct,
  initialRelatedProducts,
  initialSession,
}: {
  slug: string
  initialProduct: GetProductBySlugResponse
  initialRelatedProducts: ProductSummary[]
  initialSession?: InitialSession
}) {
  const { product, loading, error } = useProductBySlug(
    {
      slug,
    },
    initialProduct,
  )

  const { addToCart } = useCart()

  const [isAdding, setIsAdding] = useState(false)
  const [addError, setAddError] = useState<string | null>(null)

  const isAuthenticated = initialSession?.isAuthenticated ?? false
  const currentUserId = initialSession?.userId ?? null

  const [reviewSummary, setReviewSummary] = useState<{
    averageRating: number
    reviewCount: number
    ratingDistribution: { rating: number; count: number; percentage: number }[]
  } | undefined>(undefined)
  const [existingReview, setExistingReview] = useState<{
    id: string
    authorName: string | null
    rating: number
    title: string | null
    comment: string
    status: string
  } | null>(null)
  const [reviewLoading, setReviewLoading] = useState(false)

  const categoryId = product?.categoryId ?? 0

  const { productsByCategoryId: relatedProducts, loading: relatedLoading } =
    useProductsByCategoryId(
      {
        categoryId,
      },
      initialRelatedProducts,
    )

  const categoryIcon = useMemo(
    () => product?.category?.iconPath || '/images/makeup.svg',
    [product?.category?.iconPath],
  )

  const description = product
    ? product.description?.trim() || product.solution?.trim() || ''
    : ''

  useEffect(() => {
    let cancelled = false

    async function fetchReviewData() {
      if (!product) return

      setReviewLoading(true)
      try {
        // Fetch rating summary
        const summaryRes = await fetch(
          `/api/shop/products/${product.slug}/reviews/summary`,
          { credentials: 'include' }
        )
        if (summaryRes.ok) {
          const summary = await summaryRes.json()
          if (!cancelled) setReviewSummary(summary)
        }

        // Fetch existing user review if authenticated
        if (isAuthenticated && currentUserId) {
          try {
            const meRes = await fetch(
              `/api/shop/products/${product.slug}/reviews/me`,
              { credentials: 'include' }
            )
            if (meRes.ok) {
              const meData = await meRes.json()
              if (!cancelled && meData.review) {
                setExistingReview(meData.review)
              }
            }
          } catch {
            // Non-critical; fail silently
          }
        }
      } catch {
        // Review data is non-critical; fail silently
      } finally {
        if (!cancelled) setReviewLoading(false)
      }
    }

    fetchReviewData()

    return () => {
      cancelled = true
    }
  }, [product, isAuthenticated, currentUserId])

  const handleAddToCart = useCallback(
    async (e: React.MouseEvent<HTMLButtonElement>) => {
      e.preventDefault()
      e.stopPropagation()

      if (isAdding || !product) return

      setIsAdding(true)
      setAddError(null)

      try {
        await addToCart(product.id, 1)
      } catch {
        setAddError('افزودن به سبد خرید ناموفق بود. دوباره تلاش کنید.')
      } finally {
        setIsAdding(false)
      }
    },
    [addToCart, isAdding, product],
  )

  return (
    <LoadingBar loading={loading} error={error}>
      {product ? (
        <>
          <main className="mt-5">
            {/* =================================================
                MOBILE
            ================================================== */}
            <section
              className="relative lg:hidden"
              aria-labelledby="product-title-mobile"
            >
              <div className="sticky top-0 z-0 w-full">
                <div className="bg-page mx-auto w-full overflow-hidden rounded-[35px] px-4 pb-4">
                  <ProductImage
                    src={product.image}
                    alt={`تصویر ${product.title}`}
                    categoryIcon={categoryIcon}
                    mobile
                    priority
                  />
                </div>
              </div>

              <div className="relative z-10 -mt-1 w-full space-y-4 rounded-t-[30px] bg-white px-4 pt-3 shadow-[0_-8px_20px_-10px_rgba(20,22,30,0.35)]">
                <div
                  className="mx-auto mb-7 h-1.25 w-15 rounded-full bg-black/15"
                  aria-hidden="true"
                />

                <h1
                  id="product-title-mobile"
                  className="font-aria text-color-title-on-light text-3xl font-extrabold sm:text-[40px]"
                >
                  {product.title}
                </h1>

                <ProductIcons icons={product.icons} mobile />

                <ProductGains gains={product.gains} mobile />

                <section aria-labelledby="description-mobile">
                  <h2
                    id="description-mobile"
                    className="font-aria text-color-title-on-light text-lg font-extrabold"
                  >
                    توضیحات
                  </h2>

                  {description ? (
                    <p className="font-ray mt-2.5 max-w-xl text-sm leading-6 text-black sm:text-sm">
                      {description}
                    </p>
                  ) : null}
                </section>

                <section aria-labelledby="seller-mobile">
                  <h2
                    id="seller-mobile"
                    className="font-aria text-color-title-on-light text-lg font-extrabold"
                  >
                    فروشنده
                  </h2>

                  <div className="mt-3.75">
                    <SellerInfo />
                  </div>
                </section>

                <Questions faqs={product.faqs} idPrefix="mobile" />
              </div>
            </section>

            {/* =================================================
                DESKTOP
            ================================================== */}
            <section
              className="container hidden lg:flex lg:flex-col lg:items-center"
              aria-labelledby="product-title-desktop"
            >
              <div className="flex w-full items-center justify-between gap-5">
                {/* Product Image */}
                <div className="w-full max-w-sm">
                  <ProductImage
                    src={product.image}
                    alt={`تصویر ${product.title}`}
                    categoryIcon={categoryIcon}
                  />
                </div>

                {/* Product Information */}
                <div className="max-xl:max-w-[430px]">
                  <h2
                    id="product-title-desktop"
                    className="font-aria text-color-title-on-light text-2xl font-extrabold sm:text-[32px]"
                  >
                    {product.title}
                  </h2>

                  <ProductIcons icons={product.icons} />

                  <ProductGains gains={product.gains} />

                  <section
                    className="mt-5"
                    aria-labelledby="description-desktop"
                  >
                    <h2
                      id="description-desktop"
                      className="font-aria text-xl font-extrabold text-black"
                    >
                      توضیحات
                    </h2>

                    {description ? (
                      <p className="font-ray text-color-body-on-light mt-2.5 max-w-xl text-xs sm:text-sm xl:text-base">
                        {description}
                      </p>
                    ) : null}
                  </section>
                </div>

                {/* Seller + Cart */}
                <div className="flex w-full max-w-[400px] min-w-[300px] flex-1 flex-col items-center gap-4.5">
                  <section
                    className="font-aria text-color-title-on-light w-full text-lg font-extrabold"
                    aria-labelledby="seller-desktop"
                  >
                    <h2 id="seller-desktop">فروشنده</h2>

                    <div className="mt-3.75">
                      <SellerInfo />
                    </div>
                  </section>

                  <div className="flex w-full justify-between gap-x-5 sm:items-center">
                    <AddToCartButton
                      productTitle={product.title}
                      isAdding={isAdding}
                      onClick={handleAddToCart}
                    />

                    <ProductPrice
                      price={product.price}
                      discount={product.discount}
                      discountedPrice={product.discountedPrice}
                    />
                  </div>

                  {addError && (
                    <p
                      className="font-ray mt-3 text-sm text-red-500"
                      role="alert"
                    >
                      {addError}
                    </p>
                  )}
                </div>
              </div>

              <Questions faqs={product.faqs} idPrefix="desktop" />
            </section>

            {/* =================================================
                RELATED PRODUCTS
            ================================================== */}
            {relatedProducts?.length ? (
              <section
                className="container mt-11 flex w-full flex-col"
                aria-labelledby="related-products-title"
              >
                <div className="text-color-title-on-light flex flex-col">
                  <h2
                    id="related-products-title"
                    className="font-aria text-2xl font-extrabold xl:text-[34px]"
                  >
                    محصولات مشابه
                  </h2>
                </div>

                <div className="flex min-h-[280px] items-center justify-center pb-5">
                  {relatedLoading ? (
                    <div
                      className="py-10 text-center"
                      aria-live="polite"
                      role="status"
                    >
                      در حال بارگذاری محصولات مشابه...
                    </div>
                  ) : (
                    <ProductSwiper products={relatedProducts} />
                  )}
                </div>
              </section>
            ) : relatedLoading ? (
              <section
                className="container mt-11 flex min-h-[280px] items-center justify-center"
                aria-label="محصولات مشابه"
                aria-live="polite"
              >
                <span className="text-sm text-gray-500">
                  در حال بارگذاری محصولات مشابه...
                </span>
              </section>
            ) : null}
          </main>

          {/* =================================================
              PRODUCT REVIEWS
          ================================================== */}
          {product && (
            <ProductReviewSection
              productId={product.id}
              productSlug={product.slug}
              isAuthenticated={isAuthenticated}
              currentUserId={currentUserId}
              existingReview={existingReview}
              summary={reviewSummary}
            />
          )}
        {/* =================================================
            MOBILE STICKY CART
        ================================================== */}
          <div className="fixed right-0 bottom-0 left-0 z-50 lg:hidden">
            <div className="bg-white/95 px-6 py-3 shadow-[0_-8px_30px_rgba(20,22,30,0.12)] backdrop-blur-md">
              <div className="flex items-center justify-between gap-4">
                <AddToCartButton
                  productTitle={product.title}
                  isAdding={isAdding}
                  onClick={handleAddToCart}
                  mobile
                />

                <ProductPrice
                  price={product.price}
                  discount={product.discount}
                  discountedPrice={product.discountedPrice}
                />
              </div>

              {addError && (
                <p
                  className="font-ray mt-2 text-center text-xs text-red-500"
                  role="alert"
                >
                  {addError}
                </p>
              )}
            </div>
          </div>
        </>
      ) : null}
    </LoadingBar>
  )
}
