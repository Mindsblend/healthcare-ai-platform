import { UpdateBlogInput, UpdateBlogResponse } from '../../shop.types'

export async function updateBlogAction(
  input: UpdateBlogInput,
): Promise<UpdateBlogResponse> {
  const response = await fetch('/api/shop/blogs/update', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  })

  let data: any = null

  try {
    data = await response.json()
  } catch {
    throw new Error('INVALID_SERVER_RESPONSE')
  }

  if (!response.ok) {
    throw new Error(data?.error?.message || data?.error || 'UPDATE_BLOG_FAILED')
  }

  return data
}
