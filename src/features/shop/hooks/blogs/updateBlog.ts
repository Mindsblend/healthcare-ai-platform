// features/shop/blogs/hooks/useUpdateBlog.ts

import { useState } from 'react'
import { updateBlogAction } from '../../actions/blogs/updateBlogAction'
import { UpdateBlogInput, UpdateBlogResponse } from '../../shop.types'

export function useUpdateBlog() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  const [data, setData] = useState<UpdateBlogResponse | null>(null)

  async function updateBlog(input: UpdateBlogInput) {
    setLoading(true)
    setError(null)

    try {
      const result = await updateBlogAction(input)
      setData(result)
      return result
    } catch (err) {
      setError(err as Error)
      throw err
    } finally {
      setLoading(false)
    }
  }

  return {
    updateBlog,
    loading,
    error,
    data,
  }
}
