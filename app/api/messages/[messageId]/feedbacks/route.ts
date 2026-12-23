import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { client, requireAuth } from '@/app/api/utils/common'

export async function POST(request: NextRequest, { params }: {
  params: Promise<{ messageId: string }>
}) {
  const { ctx, unauthorizedResponse } = requireAuth(request)
  if (unauthorizedResponse || !ctx) { return unauthorizedResponse! }

  try {
    const body = await request.json()
    const { rating } = body
    const { messageId } = await params
    const { data } = await client.messageFeedback(messageId, rating, ctx.user)
    return NextResponse.json(data)
  }
  catch (error: any) {
    return NextResponse.json({ error: error?.message || 'Error enviando valoración' }, { status: 500 })
  }
}
