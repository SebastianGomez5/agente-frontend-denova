import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { client, requireAuth } from '@/app/api/utils/common'

export async function GET(request: NextRequest) {
  const { ctx, unauthorizedResponse } = requireAuth(request)
  if (unauthorizedResponse || !ctx) { return unauthorizedResponse! }

  try {
    const { data } = await client.getApplicationParameters(ctx.user)
    return NextResponse.json(data as object)
  }
  catch {
    return NextResponse.json({})
  }
}
