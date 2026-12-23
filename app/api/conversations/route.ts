import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { client, requireAuth } from '@/app/api/utils/common'

export async function GET(request: NextRequest) {
  const { ctx, unauthorizedResponse } = requireAuth(request)
  if (unauthorizedResponse || !ctx) { return unauthorizedResponse! }

  try {
    const { searchParams } = new URL(request.url)
    const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit')) || 100))
    const firstId = searchParams.get('first_id') || ''

    const { data }: any = await client.getConversations(ctx.user, firstId || undefined, limit)
    const list = Array.isArray(data?.data) ? data.data : []
    list.sort((a: any, b: any) => {
      const timeA = Math.max(Number(a.updated_at || 0), Number(a.created_at || 0))
      const timeB = Math.max(Number(b.updated_at || 0), Number(b.created_at || 0))
      return timeB - timeA
    })

    return NextResponse.json({
      ...data,
      data: list,
    })
  }
  catch (error: any) {
    return NextResponse.json(
      { data: [], error: error?.message || 'Error cargando conversaciones' },
      { status: 200 },
    )
  }
}
