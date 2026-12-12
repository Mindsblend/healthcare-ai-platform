import Link from 'next/link'

import { productCategoryPath } from '@/lib/product-seo'

type ProductBreadcrumbsProps = {
  title: string
  category?: {
    id: number
    name: string
  } | null
}

/**
 * Visible breadcrumb navigation that mirrors the BreadcrumbList JSON-LD.
 * Category links use the same filtered listing URL as the site navigation.
 */
export default function ProductBreadcrumbs({
  title,
  category,
}: ProductBreadcrumbsProps) {
  return (
    <nav aria-label="مسیر صفحه" className="container pt-4 sm:pt-6">
      <ol className="font-ray text-color-body-on-light flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] sm:text-xs">
        <li>
          <Link href="/" className="transition-colors hover:text-black">
            خانه
          </Link>
        </li>

        <li aria-hidden="true" className="text-gray-300">
          /
        </li>

        <li>
          <Link href="/products" className="transition-colors hover:text-black">
            محصولات
          </Link>
        </li>

        {category ? (
          <>
            <li aria-hidden="true" className="text-gray-300">
              /
            </li>

            <li>
              <Link
                href={productCategoryPath(category.id)}
                className="transition-colors hover:text-black"
              >
                {category.name}
              </Link>
            </li>
          </>
        ) : null}

        <li aria-hidden="true" className="text-gray-300">
          /
        </li>

        <li
          aria-current="page"
          className="line-clamp-1 max-w-[60vw] text-gray-800 sm:max-w-sm"
        >
          {title}
        </li>
      </ol>
    </nav>
  )
}
