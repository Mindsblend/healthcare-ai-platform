import { NextRequest } from 'next/server'
import { ProductService } from '@/features/shop/services/ProductService'
import { ProductDetail } from '@/features/shop/shop.types'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug: rawSlug } = await params
    const slug = decodeURIComponent(rawSlug)

    const product = await ProductService.fetchProductBySlug({ slug })

    if (!product) {
      return new Response(JSON.stringify({ error: 'Product not found' }), {
        status: 404,
      })
    }

    const tagged = product as ProductDetail & {
      productTags: { tagId: number }[]
    }
    const { productTags, ...rest } = tagged
    const serialized = {
      ...rest,
      tagIds: (productTags ?? []).map((pt) => pt.tagId),
    }

    return new Response(JSON.stringify(serialized), { status: 200 })
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to fetch product' }), {
      status: 500,
    })
  }
}
