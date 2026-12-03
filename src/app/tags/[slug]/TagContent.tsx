'use client'

import { useProductsPreview } from '@/features/shop/hooks/products/useProductsPreview'
import LoadingBar from '@/components/layout/LoadingBar'
import QuickPicks, { type QuickPickSource } from './QuickPicks'
import TagProducts from './TagProducts'

export default function TagContent({
  tagName,
  tagSlug,
  products,
}: {
  tagName: string
  tagSlug: string
  /** محصولات تگ به ترتیب پرفروش‌ترین */
  products: QuickPickSource[]
}) {
  // محصولات فقط همین‌جا گرفته می‌شوند و به هر دو بخش پاس داده می‌شوند
  const preview = useProductsPreview()

  return (
    <LoadingBar
      loading={preview.loading}
      error={preview.error}
      loadingText="در حال بارگذاری محصولات مرتبط"
    >
      <QuickPicks tagName={tagName} products={products} preview={preview} />

      <TagProducts
        tagName={tagName}
        tagSlug={tagSlug}
        productIds={products.map((p) => p.id)}
        preview={preview}
      />
    </LoadingBar>
  )
}
