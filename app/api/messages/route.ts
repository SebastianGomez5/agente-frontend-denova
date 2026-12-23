import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { client, requireAuth } from '@/app/api/utils/common'

export async function GET(request: NextRequest) {
  const { ctx, unauthorizedResponse } = requireAuth(request)
  if (unauthorizedResponse || !ctx) { return unauthorizedResponse! }

  const { searchParams } = new URL(request.url)
  const conversationId = searchParams.get('conversation_id')
  const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit')) || 100))

  if (!conversationId) {
    return NextResponse.json({ data: [] })
  }

  try {
    const { data }: any = await client.getConversationMessages(ctx.user, conversationId, null, limit)
    return NextResponse.json(data)
  }
  catch (error: any) {
    return NextResponse.json({
      data: [],
      error: error?.message || 'No se pudo cargar el historial de mensajes',
    })
  }
}
