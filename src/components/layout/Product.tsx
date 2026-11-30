'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'

import { ProductSummary } from '@/features/shop/shop.types'
import { useCart } from '@/features/shop/hooks/cart/useCart'

interface Props {
  product: ProductSummary
  variant?: 'card' | 'row'
}

const Product = ({ product, variant = 'card' }: Props) => {
  const { addToCart } = useCart()

  const [isAdding, setIsAdding] = useState(false)
  const [addError, setAddError] = useState<string | null>(null)

  const productUrl = `/products/${product.slug}`

  // Use the discounted price only when it is valid and lower than
  // the original price.
  const originalPrice = Number(product.price)
  const discount = Number(product.discount ?? 0)

  const discountedPrice =
    product.discountedPrice == null ? null : Number(product.discountedPrice)

  const hasDiscount =
    Number.isFinite(originalPrice) &&
    Number.isFinite(discountedPrice) &&
    discount > 0 &&
    originalPrice > 0 &&
    discountedPrice! >= 0 &&
    discountedPrice! < originalPrice

  const displayedPrice =
    hasDiscount && discountedPrice !== null ? discountedPrice : originalPrice

  const formatPrice = (price: number) => price.toLocaleString('fa-IR')

  const handleAddToCart = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault()
    e.stopPropagation()

    if (isAdding) return

    setIsAdding(true)
    setAddError(null)

    try {
      await addToCart(product.id, 1)
    } catch {
      setAddError('افزودن به سبد خرید ناموفق بود. دوباره تلاش کنید.')
    } finally {
      setIsAdding(false)
    }
  }

  const categoryIcon = product.category?.iconPath || '/images/makeup.webp'
  const hasImage = Boolean(product.image) && product.image.trim() !== ''

  const Price = ({ mode = 'card' }: { mode?: 'card' | 'row' }) => {
    if (mode === 'row') {
      return (
        <div className="flex items-end gap-1">
          <div className="flex flex-col">
            {hasDiscount && (
              <div className="flex items-center gap-1.5">
                <span className="font-ray self-end rounded-full bg-red-100 px-1.5 py-0.5 text-xs font-bold text-red-600">
                  {formatPrice(discount)}٪
                </span>
                <span className="font-ray text-base text-gray-400 line-through">
                  {formatPrice(originalPrice)}
                </span>
              </div>
            )}

            <span className="font-aria text-color-title-on-light flex items-center gap-0.5 self-end text-base font-extrabold">
              {formatPrice(displayedPrice)}
              <Image
                src="/images/toman.svg"
                alt="تومان"
                width={19}
                height={19}
              />
            </span>
          </div>
        </div>
      )
    }

    return (
      <div className="flex h-[34px] flex-col items-start justify-end sm:h-auto sm:items-end sm:justify-start">
        {hasDiscount && (
          <div className="flex h-4 items-center gap-1 sm:h-auto sm:gap-1.5">
            <span className="font-ray inline-flex h-4 min-w-[34px] items-center justify-center rounded-full bg-[#D32F2F] px-1 text-[10px] leading-4 font-bold text-white sm:h-auto sm:min-w-0 sm:bg-red-100 sm:px-1.5 sm:py-0.5 sm:text-xs sm:text-red-600">
              {formatPrice(discount)}٪
            </span>
            <span className="font-ray text-xs leading-[19px] font-medium text-[#C0C2C5] line-through sm:text-sm sm:leading-normal sm:text-gray-400">
              {formatPrice(originalPrice)}
            </span>
          </div>
        )}

        <span className="font-aria sm:text-color-title-on-light flex h-[18px] items-center gap-1 text-base leading-[21px] font-bold text-black sm:h-auto sm:gap-0.5 sm:leading-normal sm:font-extrabold">
          {formatPrice(displayedPrice)}
          <Image
            src="/images/toman.svg"
            alt="تومان"
            width={19}
            height={19}
            className="h-3.5 w-3.5 sm:h-[19px] sm:w-[19px]"
          />
        </span>
      </div>
    )
  }

  /* ROW VARIANT */
  if (variant === 'row') {
    return (
      <article className="flex gap-3 border-b border-gray-200 py-4 first:pt-0 last:border-b-0">
        <Link
          href={productUrl}
          aria-label={`مشاهده ${product.title}`}
          className="relative block h-28 w-28 shrink-0 overflow-hidden rounded-2xl bg-gray-100"
        >
          {hasImage ? (
            <Image
              src={product.image!}
              alt={product.title}
              fill
              sizes="112px"
              className="object-cover"
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-xs text-gray-400">
              بدون تصویر
            </span>
          )}
        </Link>

        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div className="text-color-title-on-light">
            <h2 className="font-ray line-clamp-2 text-[15px] leading-6 font-extrabold">
              <Link href={productUrl}>{product.title}</Link>
            </h2>

            <p className="font-ray mt-1 line-clamp-2 text-xs font-medium text-[#555555]">
              {product.solution}
            </p>
          </div>

          <div className="mt-3 flex items-end justify-between gap-2">
            <Price mode="row" />

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={isAdding}
              aria-label={`افزودن ${product.title} به سبد خرید`}
              className="text-color-title-on-dark font-ray flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-black px-3.5 text-xs font-bold whitespace-nowrap transition hover:bg-gray-800 disabled:cursor-wait disabled:opacity-70"
            >
              {isAdding ? (
                'در حال افزودن'
              ) : (
                <>
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                  افزودن
                </>
              )}
            </button>
          </div>

          {addError && (
            <p role="alert" className="font-ray mt-1 text-xs text-red-600">
              {addError}
            </p>
          )}
        </div>
      </article>
    )
  }

  /* CARD VARIANT */
  return (
    <article className="flex h-[308px] w-[221px] shrink-0 flex-col rounded-[18px] bg-white p-2 shadow-[0_0_5px_rgba(0,0,0,0.15)] sm:h-auto sm:max-h-min sm:w-full  sm:shrink sm:rounded-[20px] sm:border sm:border-black/25 sm:p-2.5 sm:shadow-none">
      <Link
        href={productUrl}
        aria-label={`مشاهده ${product.title}`}
        className="block w-full"
      >
        {hasImage ? (
          <div className="relative h-[178px] w-full overflow-hidden rounded-[12px] bg-[#F2F2F2] sm:aspect-square sm:h-auto sm:rounded-[16.5px]">
            <Image
              src={product.image!}
              alt={product.title}
              fill
              sizes="(max-width: 640px) 205px, (max-width: 1280px) 50vw, 25vw"
              className="object-cover"
            />

            <div
              className="bg-page absolute top-3.5 right-4 z-10 hidden h-10 w-10 items-center justify-center rounded-full p-2.5 sm:flex"
              aria-hidden="true"
            >
              <Image src={categoryIcon} alt="" width={20} height={20} />
            </div>
          </div>
        ) : (
          <div className="relative flex h-[178px] w-full items-center justify-center rounded-[12px] bg-[#F2F2F2] sm:aspect-square sm:h-auto sm:rounded-[16.5px] sm:bg-gray-100">
            <div
              className="bg-page absolute top-3.5 right-4 z-10 hidden h-10 w-10 items-center justify-center rounded-full p-2.5 sm:flex"
              aria-hidden="true"
            >
              <Image src={categoryIcon} alt="" width={20} height={20} />
            </div>

            <span className="text-xs text-gray-400 sm:text-sm">بدون تصویر</span>
          </div>
        )}
      </Link>

      <div className="mt-2 flex h-[106px] w-full flex-col justify-between gap-1 rounded-[12px] bg-[#F2F2F2] px-[14px] py-3 sm:mt-2.5 sm:h-auto sm:flex-1 sm:gap-4 sm:rounded-[16.5px] sm:px-5 sm:py-4">
        <div className="flex flex-col gap-[3px] text-right sm:gap-0.5">
          <h2 className="font-aria sm:text-color-title-on-light line-clamp-1 text-base font-extrabold text-black sm:line-clamp-none sm:text-xl sm:leading-normal">
            <Link
              href={productUrl}
              className="transition-opacity hover:opacity-80"
            >
              {product.title}
            </Link>
          </h2>

          <p className="font-ray line-clamp-1 text-[12px] font-medium text-[#555555] sm:mt-0.5 sm:line-clamp-none sm:max-w-75 sm:text-sm sm:leading-normal">
            {product.solution}
          </p>
        </div>

        <div className="flex w-full items-end justify-start gap-x-2 sm:items-center sm:justify-between xl:gap-x-3">
          <div className="hidden flex-col items-start gap-1 sm:flex">
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={isAdding}
              aria-label={`افزودن ${product.title} به سبد خرید`}
              className="text-color-title-on-dark font-ray flex h-10 w-auto cursor-pointer items-center justify-center gap-3 rounded-full bg-black px-4 text-sm font-medium whitespace-nowrap transition hover:bg-gray-800 disabled:cursor-wait disabled:opacity-70 2xl:h-12 2xl:text-base"
            >
              {isAdding ? 'در حال افزودن...' : 'افزودن به سبد خرید'}
            </button>

            {addError && (
              <p role="alert" className="font-ray text-xs text-red-600">
                {addError}
              </p>
            )}
          </div>

          <Price mode="card" />
        </div>
      </div>
    </article>
  )
}

export default Product
