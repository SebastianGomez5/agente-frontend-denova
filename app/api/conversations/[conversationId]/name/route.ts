import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { client, requireAuth } from '@/app/api/utils/common'

export async function POST(request: NextRequest, { params }: {
  params: Promise<{ conversationId: string }>
}) {
  const { ctx, unauthorizedResponse } = requireAuth(request)
  if (unauthorizedResponse || !ctx) { return unauthorizedResponse! }

  try {
    const body = await request.json()
    const {
      auto_generate,
      name,
    } = body
    const { conversationId } = await params

    const { data } = await client.renameConversation(conversationId, name, ctx.user, auto_generate)
    return NextResponse.json(data)
  }
  catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Error renombrando conversación' },
      { status: 500 },
    )
  }
}
