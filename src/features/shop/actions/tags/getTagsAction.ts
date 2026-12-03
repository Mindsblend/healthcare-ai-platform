import { GetTagsResponse } from '../../shop.types'

export async function getTags(): Promise<GetTagsResponse> {
  const res = await fetch('/api/shop/tags', { cache: 'no-store' })

  if (!res.ok) throw new Error('Failed to get tags')

  return res.json()
}
