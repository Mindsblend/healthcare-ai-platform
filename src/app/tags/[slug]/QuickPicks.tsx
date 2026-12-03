'use client'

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

// discountedPrice اولویت دارد؛ در غیر این صورت discount به‌عنوان «درصد» حساب می‌شود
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
  'grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 xl:gap-[38px]'

export default function QuickPicks({
  tagName,
  products,
  preview: { productsPreview, loading },
}: {
  tagName: string
  /** محصولات تگ به ترتیب پرفروش‌ترین */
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
  // ارزان‌ترین بر اساس قیمت نهایی (بعد از تخفیف)
  const cheapest = items
    .slice(1)
    .sort(
      (a, b) => (a.pricing?.final ?? Infinity) - (b.pricing?.final ?? Infinity),
    )[0]
  const third = items.slice(1).find((i) => i !== cheapest)

  // ترتیب از راست به چپ، مطابق دیزاین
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
    <section className="container-wide flex flex-col gap-6 pt-6 pb-4 lg:pt-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <h2 className="font-aria text-xl leading-[31px] font-extrabold text-black sm:text-2xl">
          پیشنهاد های سریع برای «{tagName}»
        </h2>

        <div className="flex items-center gap-[10px] self-end sm:self-auto">
          <span aria-hidden="true" className="text-lg leading-none">
            🏆
          </span>
          <span className="font-ray text-sm leading-[29px] font-medium text-black sm:text-lg">
            ۳ انتخاب برتر بر اساس رضایت خریداران
          </span>
        </div>
      </div>

      {loading ? (
        <div className={GRID} aria-hidden="true">
          {products.slice(0, 3).map((p) => (
            <div
              key={p.id}
              className="h-[148px] animate-pulse rounded-[23px] bg-gray-100"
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
                className="relative flex h-[148px] min-w-0 items-center gap-3 rounded-[23px] border border-[#ECEDEF] bg-white px-3 py-[13px] transition-shadow hover:shadow-[0_5px_20px_rgba(0,0,0,0.05)] sm:gap-[18px] sm:px-4"
              >
                {/* در RTL اولین فرزند سمت راست است */}
                <div className="h-[96px] w-[96px] shrink-0 overflow-hidden rounded-[18px] bg-[#F2F2F2] sm:h-[120px] sm:w-[120px]">
                  <img
                    src={source.image}
                    alt={source.title}
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="flex min-w-0 flex-1 flex-col items-start gap-[10px] text-right">
                  <span
                    className={`font-ray block h-6 max-w-full truncate rounded-[43px] px-4 text-xs leading-6 font-medium ${badgeClass}`}
                  >
                    {badge}
                  </span>

                  <div className="flex w-full min-w-0 flex-col gap-[2px]">
                    {/* after:inset-0 کل کارت را کلیک‌پذیر می‌کند */}
                    <Link
                      href={href}
                      title={source.title}
                      className={`font-aria truncate font-bold text-black after:absolute after:inset-0 ${
                        featured
                          ? 'text-base leading-[23px] sm:text-lg'
                          : 'text-sm leading-[21px] sm:text-base'
                      }`}
                    >
                      {source.title}
                    </Link>
                    <p className="font-ray h-[19px] truncate text-xs leading-[19px] font-medium text-[#555555]">
                      {description}
                    </p>
                  </div>

                  {pricing ? (
                    <div className="flex w-full min-w-0 flex-wrap items-center gap-x-2">
                      <span className="font-aria text-sm leading-[21px] font-bold whitespace-nowrap text-black sm:text-base">
                        {fmt(pricing.final)} تومان
                      </span>

                      {pricing.percent > 0 && (
                        <>
                          <del className="font-ray text-xs whitespace-nowrap text-[#999999]">
                            <span className="sr-only">قیمت قبل: </span>
                            {fmt(pricing.price)}
                          </del>
                          <span className="font-ray rounded-full bg-[#E5484D] px-2 text-[11px] leading-[18px] font-bold text-white">
                            ٪{fmt(pricing.percent)}
                          </span>
                        </>
                      )}
                    </div>
                  ) : (
                    <span className="font-ray text-xs leading-[21px] font-medium text-[#555555]">
                      مشاهده قیمت
                    </span>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
