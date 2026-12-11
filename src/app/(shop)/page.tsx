'use client'

import { useFeedCategories } from '@/features/shop/hooks/feed/useFeedCategories'
import { useCollections } from '@/features/shop/hooks/collections/useCollections'
import ShopHeroSection from '@/components/domain/shop/ShopHeroSection'
import ProductCategorySection from '@/components/domain/shop/ProductCategorySection'
import ShopProductsSection from '@/components/domain/shop/ShopProductsSection'
import ShopBundle from '@/components/domain/shop/ShopBundle'
import BlogsSection from '@/components/domain/(interface)/BlogsSection'
import { Fragment } from 'react/jsx-runtime'
import LoadingBar from '@/components/layout/LoadingBar'

export default function Shop() {
  const {
    feedCategories,
    loading: categoriesLoading,
    error: categoriesError,
  } = useFeedCategories()

  const {
    collections,
    loading: collectionsLoading,
    error: collectionsError,
  } = useCollections()

  const activeCollections = (collections || []).filter(
    (collection) =>
      collection.isActive === true &&
      collection.price > 0 &&
      (collection.products?.length ?? 0) > 0,
  )

  const categoriesWithProducts =
    feedCategories?.filter(
      (cat) =>
        cat.slug !== 'limited-offers' &&
        cat.products &&
        cat.products.length > 0,
    ) || []

  const isLoading = categoriesLoading || collectionsLoading

  return (
    <div>
      <ShopHeroSection />
      <ProductCategorySection />

      <LoadingBar
        loading={isLoading}
        error={categoriesError || collectionsError}
      >
        {categoriesWithProducts.map((category, index) => (
          <Fragment key={category.id}>
            <ShopProductsSection
              title={category.name}
              description=""
              products={category.products}
            />

            {index === 0 && activeCollections.length > 0 && (
              <ShopBundle collections={activeCollections} />
            )}
          </Fragment>
        ))}
      </LoadingBar>

      <BlogsSection />
    </div>
  )
}
