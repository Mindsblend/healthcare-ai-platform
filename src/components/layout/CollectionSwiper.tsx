'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import type {
  BundleCollectionItem,
  BundleProductItem,
} from '@/components/types/collections.types'

interface CollectionBundleSliderProps {
  collections: BundleCollectionItem[]
  onAddToCart?: (collection: BundleCollectionItem) => void
}

function getProductImage(product: BundleProductItem): string {
  if (product.image) return product.image
  if (product.images && product.images.length > 0) return product.images[0]
  return '/images/placeholder.png'
}

export default function CollectionBundleSlider({
  collections,
  onAddToCart,
}: CollectionBundleSliderProps) {
  const [activeIndex, setActiveIndex] = useState(0)

  if (!collections.length) return null

  const current = collections[activeIndex] ?? collections[0]
  const bundleProducts = current.products
    .slice(0, 3)
    .map((item) => item.product)

  // محاسبه مجموع قیمت محصولات و میزان سود پکیج
  const productsTotalPrice = bundleProducts.reduce(
    (sum, item) => sum + (item.price || 0),
    0,
  )
  const hasBundleDiscount =
    productsTotalPrice > 0 && productsTotalPrice > current.price
  const savingsAmount = hasBundleDiscount
    ? productsTotalPrice - current.price
    : 0
  const discountPercent = hasBundleDiscount
    ? Math.round((savingsAmount / productsTotalPrice) * 100)
    : 0

  return (
    <section
      dir="rtl"
      className="mx-auto flex w-full max-w-[1342px] flex-col items-center justify-center gap-6 bg-white px-4 xl:px-0"
    >
      {/* Frame 108 - باکس اصلی پکیج */}
      <div className="w-full rounded-[24px] border-[1.5px] border-[#F2F2F2] bg-[#F2F2F2] p-5 sm:p-8 xl:min-h-[397px] xl:p-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="flex w-full flex-col justify-between gap-8 xl:flex-row xl:items-center xl:gap-[10px]"
          >
            {/* ستون راست (در RTL): اطلاعات پکیج، قیمت و دکمه خرید */}
            <div className="flex w-full flex-col justify-between gap-[10px] xl:w-[442px] xl:shrink-0">
              {/* بخش بالایی: بج تخفیف + عنوان + توضیحات */}
              <div className="flex flex-col items-start gap-[14px] text-right">
                {hasBundleDiscount && (
                  <span className="font-ray inline-flex h-[31px] items-center rounded-full bg-[#E11D48] px-[14px] py-[6px] text-[12px] leading-[19px] font-extrabold text-white">
                    {discountPercent.toLocaleString('fa-IR')}٪ تخفیف پکیج
                  </span>
                )}

                <Link href={`/collections/${current.slug}`}>
                  <h2 className="font-aria text-[26px] leading-[36px] font-extrabold text-black transition-opacity hover:opacity-80 sm:text-[32px] sm:leading-[42px] xl:text-[36px] xl:leading-[47px]">
                    {current.name}
                  </h2>
                </Link>

                {(current.description || current.subtitle) && (
                  <p className="font-ray line-clamp-2 max-w-[448px] text-[15px] leading-[26px] font-medium text-[#555555] sm:text-[18px] sm:leading-[29px]">
                    {current.description || current.subtitle}
                  </p>
                )}
              </div>

              {/* بخش پایینی: قیمت + سود + دکمه افزودن به سبد خرید */}
              <div className="mt-2 flex flex-wrap items-end justify-between gap-5 border-t border-black/[0.07] pt-5">
                {/* بلوک قیمت */}
                <div className="flex flex-col items-start gap-[10px]">
                  {hasBundleDiscount && (
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-aria text-[20px] leading-[26px] font-medium text-[#555555] line-through sm:text-[24px] sm:leading-[30px]">
                        {productsTotalPrice.toLocaleString('fa-IR')}
                      </span>

                      <span className="font-ray inline-flex h-[28.6px] items-center rounded-full border-[0.8px] border-[#00BF42] bg-[#D5F1DD] px-3 py-1 text-[12px] leading-[19px] font-bold text-[#007926]">
                        {savingsAmount.toLocaleString('fa-IR')} تومان سود
                      </span>
                    </div>
                  )}

                  <div className="flex items-center gap-[10px]">
                    <span className="font-aria text-[28px] leading-[38px] font-extrabold text-black sm:text-[36px] sm:leading-[47px]">
                      {current.price.toLocaleString('fa-IR')}
                    </span>
                    <span className="font-ray text-[16px] leading-[26px] font-medium text-[#555555] sm:text-[18px] sm:leading-[29px]">
                      تومان
                    </span>
                  </div>
                </div>

                {/* دکمه افزودن به سبد خرید */}
                {onAddToCart ? (
                  <button
                    type="button"
                    onClick={() => onAddToCart(current)}
                    className="font-ray inline-flex h-[48px] min-w-[149px] cursor-pointer items-center justify-center rounded-[71px] bg-black px-5 text-[16px] leading-[26px] font-bold text-white transition hover:bg-neutral-800 active:scale-[0.98]"
                  >
                    افزودن به سبد خرید
                  </button>
                ) : (
                  <Link
                    href={`/collections/${current.slug}`}
                    className="font-ray inline-flex h-[48px] min-w-[149px] items-center justify-center rounded-[71px] bg-black px-5 text-[16px] leading-[26px] font-bold text-white transition hover:bg-neutral-800 active:scale-[0.98]"
                  >
                    افزودن به سبد خرید
                  </Link>
                )}
              </div>
            </div>

            {/* ستون چپ (در RTL): کارت‌های محصولات + آیکون‌های به‌علاوه */}
            <div className="flex w-full items-center gap-[12px] overflow-x-auto pb-2 xl:w-[775px] xl:shrink-0 xl:justify-end xl:overflow-visible xl:pb-0">
              {bundleProducts.map((product, idx) => {
                const discountedPrice =
                  product.discountedPrice ?? product.discountPrice ?? null

                const hasProductDiscount =
                  typeof discountedPrice === 'number' &&
                  discountedPrice > 0 &&
                  discountedPrice < product.price

                const displayPrice = hasProductDiscount
                  ? discountedPrice!
                  : product.price

                return (
                  <div
                    key={product.id}
                    className="flex shrink-0 items-center gap-[12px]"
                  >
                    {/* Article - کارت محصول */}
                    <Link
                      href={`/products/${product.slug}`}
                      className="group flex h-[298px] w-[221px] flex-col rounded-[18px] bg-white p-[8px] transition-shadow hover:shadow-md"
                    >
                      {/* باکس تصویر */}
                      <div className="relative h-[178px] w-full overflow-hidden rounded-[12px] bg-[#F2F2F2]">
                        <Image
                          src={getProductImage(product)}
                          alt={product.title || product.name || ''}
                          fill
                          sizes="205px"
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>

                      {/* باکس توضیحات و قیمت */}
                      <div className="mt-[8px] flex h-[96px] w-full flex-col justify-between rounded-[12px] bg-[#F2F2F2] p-[14px]">
                        <div className="flex flex-col gap-[3px] text-right">
                          <h3 className="font-aria truncate text-[14px] leading-[18px] font-extrabold text-black">
                            {product.title || product.name || ''}
                          </h3>
                          <p className="font-ray truncate text-[11px] leading-[18px] font-medium text-[#555555]">
                            {product.solution ||
                              product.shortDescription ||
                              product.description ||
                              ''}
                          </p>
                        </div>

                        <div className="flex items-end justify-between gap-2">
                          {hasProductDiscount ? (
                            <span className="font-aria text-[14px] leading-[16px] font-medium text-[#555555] line-through">
                              {product.price.toLocaleString('fa-IR')}
                            </span>
                          ) : (
                            <span />
                          )}

                          <div className="flex items-end gap-1">
                            <span className="font-aria text-[18px] leading-[20px] font-bold text-black">
                              {displayPrice.toLocaleString('fa-IR')}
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
                        className="flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-full border border-white/15 bg-white text-black shadow-xs"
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
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Frame 117 - دات‌های صفحه‌بندی پکیج‌ها */}
      {collections.length > 1 && (
        <div
          role="tablist"
          aria-label="انتخاب پکیج"
          className="flex items-center justify-center gap-[10px]"
        >
          {collections.map((collection, idx) => {
            const isActive = idx === activeIndex
            return (
              <button
                key={collection.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`پکیج ${idx + 1}: ${collection.name}`}
                onClick={() => setActiveIndex(idx)}
                className={`h-[6px] cursor-pointer rounded-full transition-all duration-300 ${
                  isActive
                    ? 'w-[28px] bg-black'
                    : 'w-[6px] bg-[#C8C8C8] hover:bg-neutral-400'
                }`}
              />
            )
          })}
        </div>
      )}
    </section>
  )
}
