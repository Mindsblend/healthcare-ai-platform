import { NextResponse } from 'next/server'
import { TagService } from '@/features/shop/services/TagService'

export async function GET() {
  try {
    const tags = await TagService.fetchActiveTags()
    return NextResponse.json(tags, {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    })
  } catch (error) {
    console.error('Error fetching tags:', error)
    return NextResponse.json(
      { error: 'Failed to fetch tags' },
      { status: 500 },
    )
  }
}
