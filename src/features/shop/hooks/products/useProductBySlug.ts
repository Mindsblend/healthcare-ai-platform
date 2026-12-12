'use client'

import { useEffect, useState } from 'react'
import { getProductBySlug } from '../../actions/products/getProductBySlugAction'
import {
  GetProductBySlugInput,
  GetProductBySlugResponse,
} from '../../shop.types'

/**
 * Loads a product by slug. When the route page already fetched the product on
 * the server, `initialProduct` is used for the first render and the client
 * fetch is skipped. This keeps product content in the server-rendered HTML.
 */
export function useProductBySlug(
  input: GetProductBySlugInput,
  initialProduct?: GetProductBySlugResponse | null,
) {
  const [product, setProduct] = useState<GetProductBySlugResponse | null>(
    initialProduct ?? null,
  )
  const [loading, setLoading] = useState(!initialProduct)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!input.slug) {
      setLoading(false)
      return
    }

    if (initialProduct) {
      setProduct(initialProduct)
      setLoading(false)
      return
    }

    async function load() {
      setLoading(true)
      setError(null)
      try {
        const data = await getProductBySlug(input)
        setProduct(data)
      } catch (err: any) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [input.slug, initialProduct])

  return { product, loading, error }
}
