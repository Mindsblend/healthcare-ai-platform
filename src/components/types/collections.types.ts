// features/shop/collections/types/bundle.types.ts

export interface BundleProductItem {
  id: number
  /** Product title as stored in the database. */
  title: string
  /** Alias kept for backward compatibility. */
  name?: string
  slug: string
  description?: string | null
  shortDescription?: string | null
  solution?: string | null
  image?: string | null
  images?: string[]
  price: number
  discount?: number | null
  /** Final price after discount (Prisma field). */
  discountedPrice?: number | null
  /** Alias kept for backward compatibility. */
  discountPrice?: number | null
  compareAtPrice?: number | null
}

export interface BundleCollectionItem {
  id: number
  name: string
  slug: string
  subtitle: string | null
  description: string | null
  image: string
  price: number
  products: {
    order: number
    product: BundleProductItem
  }[]
}
