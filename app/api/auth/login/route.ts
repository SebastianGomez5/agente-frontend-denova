import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { attachSessionCookie, getWordPressAuthConfig } from '@/app/api/utils/session'
import type { AuthenticatedUser } from '@/config/auth'

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) {
    return forwarded.split(',')[0].trim()
  }
  return request.headers.get('x-real-ip') || ''
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null)
    const username = typeof body?.username === 'string' ? body.username.trim() : ''
    const password = typeof body?.password === 'string' ? body.password : ''

    if (!username || !password) {
      return NextResponse.json(
        { success: false, message: 'Por favor ingresa tu usuario o correo y tu contraseña.' },
        { status: 400 },
      )
    }

    const { wpSiteUrl, authSecret } = getWordPressAuthConfig()
    if (!authSecret) {
      return NextResponse.json(
        { success: false, message: 'Autenticación no configurada en el servidor (falta DENOVA_BOT_AUTH_SECRET).' },
        { status: 503 },
      )
    }

    const clientIp = getClientIp(request)
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'X-Denova-Auth-Secret': authSecret,
    }
    if (clientIp) {
      headers['X-Forwarded-Client-IP'] = clientIp
    }

    const wpRes = await fetch(`${wpSiteUrl}/wp-json/denova-auth/v1/verify`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ username, password }),
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    })

    const wpData = await wpRes.json().catch(() => null)

    if (!wpRes.ok || !wpData?.success || !wpData?.user) {
      const status = [400, 401, 403, 429].includes(wpRes.status) ? wpRes.status : 502
      const fallbackMessage = status === 401
        ? 'Usuario o contraseña de WordPress incorrectos.'
        : status === 403
          ? 'Tu cuenta de WordPress no tiene permisos para acceder al asistente.'
          : status === 429
            ? 'Demasiados intentos fallidos. Espera unos minutos e inténtalo de nuevo.'
            : 'No se pudo verificar tus credenciales con WordPress.'

      return NextResponse.json(
        { success: false, message: wpData?.message || fallbackMessage },
        { status },
      )
    }

    const user: AuthenticatedUser = {
      id: Number(wpData.user.id),
      username: String(wpData.user.username || ''),
      email: String(wpData.user.email || ''),
      name: String(wpData.user.name || wpData.user.username || ''),
      role: String(wpData.user.role || ''),
      roles: Array.isArray(wpData.user.roles) ? wpData.user.roles.map(String) : [],
      avatar: String(wpData.user.avatar || ''),
    }

    const response = NextResponse.json({
      success: true,
      user,
      preferences: wpData.preferences || {},
    })

    attachSessionCookie(response, user)
    return response
  }
  catch (error: any) {
    const isTimeout = error?.name === 'TimeoutError' || error?.name === 'AbortError'
    return NextResponse.json(
      {
        success: false,
        message: isTimeout
          ? 'Tiempo de espera agotado conectando con WordPress. Intenta de nuevo.'
          : 'Error interno al verificar la sesión.',
      },
      { status: isTimeout ? 504 : 500 },
    )
  }
}
