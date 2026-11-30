'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import ProductSwiper from '@/components/layout/ProductSwiper'
import { useCategories } from '@/features/shop/hooks/categories/useCategories'
import { useProductsPreview } from '@/features/shop/hooks/products/useProductsPreview'
import { ProductSummary } from '@/features/shop/shop.types'

interface Props {
  title: string
  description: string
  products?: ProductSummary[]
  viewAllHref?: string
  viewAllLabel?: string
}

const ShopProductsSection = ({
  title,
  description,
  products: propProducts,
  viewAllHref = '/products',
  viewAllLabel = 'مشاهده همه',
}: Props) => {
  const { productsPreview } = useProductsPreview()
  const { categories } = useCategories()
  const products = propProducts || productsPreview
  const [isVisible, setIsVisible] = useState(false)
  const sectionRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.1, rootMargin: '100px' },
    )

    if (sectionRef.current) {
      observer.observe(sectionRef.current)
    }

    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={sectionRef}
      className="container mt-12.5 flex flex-col pl-0 sm:mt-20"
    >
      {/* Mobile Header (Content / محصولات پرفروش) */}
      <div className="flex h-8 w-full items-center justify-between gap-5 pl-4 sm:hidden">
        <h2 className="font-aria h-[31px] text-right text-[24px] leading-[31px] font-bold text-black">
          {title}
        </h2>

        {viewAllHref && (
          <Link
            href={viewAllHref}
            className="flex h-8 shrink-0 items-center gap-3"
          >
            <span className="font-ray flex items-center text-[16px] leading-[26px] font-bold whitespace-nowrap text-black">
              {viewAllLabel}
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
                d="M4.5 0.75L0.75 4.5M0.75 4.5L4.5 8.25M0.75 4.5H13.25"
                stroke="#000000"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
        )}
      </div>

      {/* Desktop Header */}
      <div className="text-color-title-on-light hidden w-full flex-wrap items-center justify-between text-right sm:flex">
        <div className="flex max-w-xl flex-col items-start">
          <h2 className="font-aria text-color-title-on-light text-3xl font-extrabold xl:text-[40px]">
            {title}
          </h2>
          <p className="font-ray font-regular text-color-body-on-light mt-1 text-sm xl:text-base">
            {description}
          </p>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-center sm:mt-3">
        {isVisible ? (
          <ProductSwiper products={products} categories={categories} />
        ) : (
          <div className="h-[308px] w-full animate-pulse rounded-lg bg-gray-200 sm:h-64" />
        )}
      </div>
    </div>
  )
}

export default ShopProductsSection
