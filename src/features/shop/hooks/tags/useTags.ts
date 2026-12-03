'use client'

import { useEffect, useState } from 'react'
import { getTags } from '../../actions/tags/getTagsAction'
import { TagSummary } from '../../shop.types'

export function useTags() {
  const [tags, setTags] = useState<TagSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      try {
        const data = await getTags()
        setTags(data)
      } catch (err: any) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  return { tags, loading, error }
}
