import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { requireAuthority } from '@/features/auth/services/sessionService'

export async function POST() {
  try {
    await requireAuthority({ requiredRole: 'USER' })
  } catch (error) {
    return NextResponse.json(
      { success: false, message: 'Unauthorized' },
      { status: 401 },
    )
  }

  try {
    const cookieStore = await cookies()
    cookieStore.delete('session')

    return NextResponse.json({
      success: true,
      message: 'Logged out successfully',
    })
  } catch (error) {
    console.error('Logout error:', error)
    return NextResponse.json(
      { success: false, message: 'Error logging out' },
      { status: 500 },
    )
  }
}
