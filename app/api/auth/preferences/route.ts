import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { getSessionFromRequest, getWordPressAuthConfig } from '@/app/api/utils/session'

export async function GET(request: NextRequest) {
  const user = getSessionFromRequest(request)
  if (!user) {
    return NextResponse.json({ success: false, message: 'No autenticado.' }, { status: 401 })
  }

  const { wpSiteUrl, authSecret } = getWordPressAuthConfig()
  if (!authSecret) {
    return NextResponse.json({ success: true, preferences: {} })
  }

  try {
    const wpRes = await fetch(`${wpSiteUrl}/wp-json/denova-auth/v1/preferences?user_id=${encodeURIComponent(String(user.id))}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'X-Denova-Auth-Secret': authSecret,
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    })

    const data = await wpRes.json().catch(() => null)
    if (!wpRes.ok || !data?.success) {
      return NextResponse.json({ success: false, preferences: {} }, { status: wpRes.status })
    }

    return NextResponse.json({ success: true, preferences: data.preferences || {} })
  }
  catch {
    return NextResponse.json({ success: false, message: 'No se pudieron cargar las preferencias desde WordPress.' }, { status: 502 })
  }
}

export async function POST(request: NextRequest) {
  const user = getSessionFromRequest(request)
  if (!user) {
    return NextResponse.json({ success: false, message: 'No autenticado.' }, { status: 401 })
  }

  const body = await request.json().catch(() => null)
  const preferences = body?.preferences
  if (!preferences || typeof preferences !== 'object') {
    return NextResponse.json({ success: false, message: 'Preferencias inválidas.' }, { status: 400 })
  }

  const { wpSiteUrl, authSecret } = getWordPressAuthConfig()
  if (!authSecret) {
    return NextResponse.json({ success: true, preferences, synced: false })
  }

  try {
    const wpRes = await fetch(`${wpSiteUrl}/wp-json/denova-auth/v1/preferences`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Denova-Auth-Secret': authSecret,
      },
      body: JSON.stringify({
        user_id: user.id,
        preferences,
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    })

    const data = await wpRes.json().catch(() => null)
    if (!wpRes.ok || !data?.success) {
      return NextResponse.json(
        { success: false, message: data?.message || 'Error guardando preferencias en WordPress.' },
        { status: wpRes.status },
      )
    }

    return NextResponse.json({
      success: true,
      synced: true,
      preferences: data.preferences || preferences,
    })
  }
  catch {
    return NextResponse.json(
      { success: false, message: 'No se pudo sincronizar con WordPress.' },
      { status: 502 },
    )
  }
}
