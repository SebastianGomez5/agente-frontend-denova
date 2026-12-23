import 'server-only'
import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { ChatClient } from 'dify-client'
import { API_KEY, API_URL, APP_ID } from '@/config'
import type { AuthenticatedUser } from '@/config/auth'
import { getSessionFromRequest } from '@/app/api/utils/session'

const userPrefix = `user_${APP_ID || 'denova'}:`

export interface AuthenticatedContext {
  sessionId: string
  user: string
  wpUser: AuthenticatedUser
}

export function requireAuth(request: NextRequest): { ctx: AuthenticatedContext | null, unauthorizedResponse: NextResponse | null } {
  const wpUser = getSessionFromRequest(request)
  if (!wpUser) {
    return {
      ctx: null,
      unauthorizedResponse: NextResponse.json(
        { error: 'unauthorized', message: 'Debes iniciar sesión con tu cuenta de WordPress.' },
        { status: 401 },
      ),
    }
  }

  const sessionId = `wp_${wpUser.id}`
  return {
    ctx: {
      sessionId,
      user: `${userPrefix}${sessionId}`,
      wpUser,
    },
    unauthorizedResponse: null,
  }
}

export const client = new ChatClient(API_KEY, API_URL || undefined)
