import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { client, requireAuth } from '@/app/api/utils/common'

export async function POST(request: NextRequest) {
  const { ctx, unauthorizedResponse } = requireAuth(request)
  if (unauthorizedResponse || !ctx) { return unauthorizedResponse! }

  try {
    const body = await request.json()
    const {
      inputs,
      query,
      files,
      conversation_id: conversationId,
      response_mode: responseMode,
    } = body

    const res = await client.createChatMessage(inputs || {}, query, ctx.user, responseMode || 'streaming', conversationId, files)
    return new Response(res.data as any, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
      },
    })
  }
  catch (e: any) {
    const status = e?.response?.status || 500
    const message = e?.response?.data?.message || e?.message || 'Error al comunicar con Dify.'
    return NextResponse.json({ error: message, message }, { status })
  }
}
