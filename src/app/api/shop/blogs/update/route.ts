import { BlogService } from '@/features/shop/services/BlogService'
import { requireAuthority } from '@/features/auth/services/sessionService'

export async function POST(req: Request) {
  await requireAuthority({ requiredRole: 'ADMIN' })
  try {
    const data = await req.json()

    if (!data?.id) {
      return new Response(JSON.stringify({ error: 'Blog id is required' }), {
        status: 400,
      })
    }

    const blog = await BlogService.updateBlog(data)
    return new Response(JSON.stringify(blog), { status: 200 })
  } catch (error: any) {
    console.error('[updateBlog API] error:', error)
    return new Response(
      JSON.stringify({ error: error.message || String(error) }),
      { status: 500 },
    )
  }
}
