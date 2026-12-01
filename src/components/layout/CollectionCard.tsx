'use client'

import Image from 'next/image'
import Link from 'next/link'
import { motion } from 'framer-motion'

interface CollectionCardProps {
  collection: {
    id: number
    name: string
    subtitle: string | null
    description: string | null
    image: string
    price: number
    slug: string
  }
  hasDiscount?: boolean
  href?: string
  priceLabel?: string
}

const CollectionCard = ({
  collection,
  hasDiscount = false,
  href,
  priceLabel = 'ارزش بازار',
}: CollectionCardProps) => {
  const targetHref = href || `/collections/${collection.slug}`

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-20px' }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="group h-full w-full"
    >
      <Link
        href={targetHref}
        className="flex h-full flex-col overflow-hidden rounded-xl border border-neutral-200/80 bg-white transition-all duration-300 hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-lg hover:shadow-black/[0.04] focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:outline-none sm:rounded-2xl"
      >
        {/* Image Container */}
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-neutral-100 sm:aspect-[16/10]">
          <Image
            src={collection.image || '/images/placeholder.png'}
            alt={collection.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />

          {/* Discount Badge */}
          {hasDiscount && (
            <div className="absolute top-2 left-2 z-10 sm:top-2.5 sm:left-2.5">
              <span className="font-ray inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[9px] font-semibold text-white shadow-xs sm:px-2.5 sm:py-1 sm:text-[10px]">
                <Image
                  src="/images/discount.svg"
                  alt=""
                  width={11}
                  height={11}
                  className="invert"
                />
                تخفیف
                <span className="hidden sm:inline">ویژه</span>
              </span>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex flex-1 flex-col p-2.5 sm:p-4">
          <div className="mb-2.5 sm:mb-3.5">
            {/* Subtitle Tag */}
            {collection.subtitle && (
              <span className="font-ray mb-1 inline-block max-w-full truncate rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-medium text-neutral-600 sm:mb-1.5 sm:rounded-md sm:px-2 sm:text-[11px]">
                {collection.subtitle}
              </span>
            )}

            {/* Title */}
            <h3 className="font-aria line-clamp-2 text-[13px] leading-snug font-bold text-neutral-950 transition-colors group-hover:text-neutral-700 sm:line-clamp-1 sm:text-base">
              {collection.name}
            </h3>

            {/* Description (Desktop / Tablet only to keep 2-col mobile clean) */}
            {collection.description && (
              <p className="font-ray mt-1 line-clamp-1 text-xs leading-5 text-neutral-500 sm:line-clamp-2">
                {collection.description}
              </p>
            )}
          </div>

          {/* Compact Footer */}
          <div className="mt-auto flex items-center justify-between gap-2 pt-1 sm:pt-3">
            <div className="min-w-0">
              <div className="flex items-baseline gap-1">
                <span className="font-aria text-[13px] font-extrabold text-neutral-950 sm:text-base">
                  {collection.price?.toLocaleString('fa-IR')}
                </span>
                <span className="font-ray text-[10px] text-neutral-500 sm:text-[11px]">
                  تومان
                </span>
              </div>
            </div>

            {/* Arrow Indicator (Hidden on mobile so price has full width) */}
            <div
              aria-hidden="true"
              className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-100 transition-all duration-300 group-hover:bg-neutral-950 sm:flex"
            >
              <Image
                src="/images/arrow.svg"
                alt=""
                width={14}
                height={14}
                className="h-3.5 w-3.5 transition-all duration-300 group-hover:-translate-x-0.5 group-hover:invert"
              />
            </div>
          </div>
        </div>
      </Link>
    </motion.article>
  )
}

export default CollectionCard
