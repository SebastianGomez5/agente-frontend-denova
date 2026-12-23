import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { clearSessionCookie, getSessionFromRequest, getWordPressAuthConfig } from '@/app/api/utils/session'

export async function GET(request: NextRequest) {
  const user = getSessionFromRequest(request)
  if (!user) {
    return NextResponse.json({ authenticated: false, user: null, preferences: null })
  }

  let preferences: Record<string, any> = {}
  const { wpSiteUrl, authSecret } = getWordPressAuthConfig()

  if (authSecret) {
    try {
      const wpRes = await fetch(`${wpSiteUrl}/wp-json/denova-auth/v1/preferences?user_id=${encodeURIComponent(String(user.id))}`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'X-Denova-Auth-Secret': authSecret,
        },
        cache: 'no-store',
        signal: AbortSignal.timeout(6000),
      })

      if (wpRes.status === 403) {
        // Role revoked in WordPress -> end session cleanly
        const revoked = NextResponse.json({ authenticated: false, user: null, preferences: null })
        clearSessionCookie(revoked)
        return revoked
      }

      if (wpRes.ok) {
        const data = await wpRes.json().catch(() => null)
        if (data?.success && data?.preferences && typeof data.preferences === 'object') {
          preferences = data.preferences
        }
      }
    }
    catch {
      // Non-blocking: allow session to continue with local fallback if WP is briefly unreachable
    }
  }

  return NextResponse.json({
    authenticated: true,
    user,
    preferences,
  })
}
