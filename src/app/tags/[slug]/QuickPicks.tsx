'use client'

import Image from 'next/image'
import Link from 'next/link'
import type { useProductsPreview } from '@/features/shop/hooks/products/useProductsPreview'

/** دیتایی که از سرور (TagService) می‌آید؛ فقط مقادیر ساده */
export type QuickPickSource = {
  id: string
  slug: string
  title: string
  image: string
  description: string
}

type PreviewItem = ReturnType<
  typeof useProductsPreview
>['productsPreview'][number]

const fmt = (n: number) => n.toLocaleString('fa-IR')

// discountedPrice اولویت دارد؛ در غیر این صورت discount به‌عنوان درصد حساب می‌شود
function getPricing(item?: PreviewItem) {
  const price = Number(item?.price)

  if (!item || !Number.isFinite(price) || price <= 0) return null

  const discounted = Number(item.discountedPrice)
  const discount = Number(item.discount)

  let final = price

  if (discounted > 0 && discounted < price) {
    final = discounted
  } else if (discount > 0 && discount < 100) {
    final = Math.round(price * (1 - discount / 100))
  }

  return {
    price,
    final,
    percent: final < price ? Math.round(((price - final) / price) * 100) : 0,
  }
}

const GRID =
  'grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3 xl:gap-[38px]'

export default function QuickPicks({
  tagName,
  products,
  preview: { productsPreview, loading },
}: {
  tagName: string
  products: QuickPickSource[]
  preview: ReturnType<typeof useProductsPreview>
}) {
  if (products.length === 0) return null

  const preview = new Map(productsPreview.map((p) => [String(p.id), p]))

  const items = products.map((source) => {
    const item = preview.get(source.id)

    return {
      source,
      pricing: getPricing(item),
      description:
        source.description ||
        (item as { description?: string | null } | undefined)?.description,
    }
  })

  const topSeller = items[0]

  // ارزان‌ترین بر اساس قیمت نهایی
  const cheapest = items
    .slice(1)
    .sort(
      (a, b) => (a.pricing?.final ?? Infinity) - (b.pricing?.final ?? Infinity),
    )[0]

  const third = items.slice(1).find((i) => i !== cheapest)

  const picks = [
    {
      data: topSeller,
      badge: `پرفروش‌ترین برای ${tagName}`,
      badgeClass: 'bg-[#B8D0FF] text-[#141414]',
      featured: true,
    },
    {
      data: cheapest,
      badge: 'گزینه اقتصادی',
      badgeClass: 'bg-[#F2F2F2] text-[#141414]',
      featured: false,
    },
    {
      data: third,
      badge: 'انتخاب محبوب',
      badgeClass: 'bg-black text-white',
      featured: false,
    },
  ]

  return (
    <section className="container-wide flex flex-col gap-4 pt-5 pb-4 sm:gap-6 sm:pt-6 lg:pt-8">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <h2 className="font-aria text-lg leading-7 font-extrabold text-black sm:text-2xl sm:leading-[31px]">
          پیشنهاد های سریع برای «{tagName}»
        </h2>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span
            aria-hidden="true"
            className="text-base leading-none sm:text-lg"
          >
            🏆
          </span>

          <span className="font-ray text-xs leading-6 font-medium text-black sm:text-lg sm:leading-[29px]">
            ۳ انتخاب برتر بر اساس رضایت خریداران
          </span>
        </div>
      </div>

      {/* Loading */}
      {loading ? (
        <div className={GRID} aria-hidden="true">
          {products.slice(0, 3).map((p) => (
            <div
              key={p.id}
              className="h-[116px] animate-pulse rounded-2xl bg-gray-100 sm:h-[148px] sm:rounded-[23px]"
            />
          ))}
        </div>
      ) : (
        <div className={GRID}>
          {picks.map(({ data, badge, badgeClass, featured }) => {
            if (!data) return null

            const { source, pricing, description } = data
            const href = `/products/${source.slug}`

            return (
              <article
                key={source.id}
                className="relative flex min-h-[116px] min-w-0 items-center gap-2.5 rounded-2xl border border-[#ECEDEF] bg-white px-2.5 py-3 transition-shadow hover:shadow-[0_5px_20px_rgba(0,0,0,0.05)] sm:min-h-[148px] sm:gap-[18px] sm:rounded-[23px] sm:px-4 sm:py-[13px]"
              >
                {/* Product Image */}
                <div className="relative h-[84px] w-[84px] shrink-0 overflow-hidden rounded-xl bg-[#F2F2F2] sm:h-[120px] sm:w-[120px] sm:rounded-[18px]">
                  <Image
                    src={source.image}
                    alt={source.title}
                    fill
                    sizes="(max-width: 639px) 84px, 120px"
                    className="object-cover"
                  />
                </div>

                {/* Content */}
                <div className="flex min-w-0 flex-1 flex-col items-start gap-2 text-right sm:gap-[10px]">
                  {/* Badge */}
                  <span
                    className={`font-ray block max-w-full truncate rounded-full px-2.5 text-[10px] leading-[22px] font-medium sm:px-4 sm:text-xs sm:leading-6 ${badgeClass} `}
                  >
                    {badge}
                  </span>

                  {/* Title & Description */}
                  <div className="flex w-full min-w-0 flex-col gap-0.5">
                    <Link
                      href={href}
                      title={source.title}
                      className={`font-aria relative z-[1] line-clamp-2 font-bold text-black ${
                        featured
                          ? 'text-sm leading-5 sm:text-lg sm:leading-[23px]'
                          : 'text-xs leading-[19px] sm:text-base sm:leading-[21px]'
                      } `}
                    >
                      {source.title}
                    </Link>

                    {description && (
                      <p className="font-ray line-clamp-1 text-[10px] leading-[17px] font-medium text-[#555555] sm:text-xs sm:leading-[19px]">
                        {description}
                      </p>
                    )}
                  </div>

                  {/* Pricing */}
                  {pricing ? (
                    <div className="flex w-full min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">
                      <span className="font-aria text-xs leading-5 font-bold whitespace-nowrap text-black sm:text-base sm:leading-[21px]">
                        {fmt(pricing.final)} تومان
                      </span>

                      {pricing.percent > 0 && (
                        <>
                          <del className="font-ray text-[10px] whitespace-nowrap text-[#999999] sm:text-xs">
                            <span className="sr-only">قیمت قبل: </span>
                            {fmt(pricing.price)}
                          </del>

                          <span className="font-ray rounded-full bg-[#E5484D] px-1.5 text-[10px] leading-[17px] font-bold text-white sm:px-2 sm:text-[11px] sm:leading-[18px]">
                            ٪{fmt(pricing.percent)}
                          </span>
                        </>
                      )}
                    </div>
                  ) : (
                    <span className="font-ray text-[10px] leading-5 font-medium text-[#555555] sm:text-xs">
                      مشاهده قیمت
                    </span>
                  )}
                </div>

                {/* Clickable card background */}
                <Link
                  href={href}
                  aria-label={`مشاهده محصول ${source.title}`}
                  className="absolute inset-0 z-0 rounded-2xl sm:rounded-[23px]"
                />
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
