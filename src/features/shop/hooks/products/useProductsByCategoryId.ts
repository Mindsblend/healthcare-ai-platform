'use client'

import { useEffect, useState } from 'react'
import { getProductsByCategory } from '../../actions/products/getProductByCategoryIdAction'
import {
  GetProductsByCategoryInput,
  GetProductsByCategoryResponse,
} from '../../shop.types'

/**
 * Loads related products for a category. The product route pre-fetches the
 * first batch on the server so related-product links are present in the
 * initial HTML; in that case the client fetch is skipped.
 */
export function useProductsByCategoryId(
  input: GetProductsByCategoryInput,
  initialProducts?: GetProductsByCategoryResponse[],
) {
  const [productsByCategoryId, setProductsByCategoryId] = useState<
    GetProductsByCategoryResponse[]
  >(initialProducts ?? [])
  const [loading, setLoading] = useState(!initialProducts)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (initialProducts) {
      setProductsByCategoryId(initialProducts)
      setLoading(false)
      return
    }

    if (!input.categoryId) {
      setLoading(false)
      return
    }

    async function load() {
      setLoading(true)
      setError(null)
      try {
        const data = await getProductsByCategory(input)
        setProductsByCategoryId(data)
      } catch (err: any) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [input.categoryId, initialProducts])

  return { productsByCategoryId, loading, error }
}
