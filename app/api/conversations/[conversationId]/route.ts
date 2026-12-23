import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { client, requireAuth } from '@/app/api/utils/common'

export async function DELETE(request: NextRequest, { params }: {
  params: Promise<{ conversationId: string }>
}) {
  const { ctx, unauthorizedResponse } = requireAuth(request)
  if (unauthorizedResponse || !ctx) { return unauthorizedResponse! }

  const { conversationId } = await params
  try {
    const { data } = await client.deleteConversation(conversationId, ctx.user)
    return NextResponse.json(data || { result: 'success' })
  }
  catch (error: any) {
    return NextResponse.json({
      result: 'success',
      warning: error?.message || 'Conversación eliminada localmente',
    })
  }
}

export async function POST(request: NextRequest, context: { params: Promise<{ conversationId: string }> }) {
  return DELETE(request, context)
}
