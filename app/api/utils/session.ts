import 'server-only'
import crypto from 'crypto'
import type { NextRequest, NextResponse } from 'next/server'
import type { AuthenticatedUser } from '@/config/auth'

export const SESSION_COOKIE_NAME = 'denova_session'
export const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60 // 30 days

interface SessionPayload extends AuthenticatedUser {
  iat: number
  exp: number
}

function getSessionSecret(): string {
  const explicit = (process.env.SESSION_SECRET || '').trim()
  if (explicit.length >= 16) {
    return explicit
  }
  const authSecret = (process.env.DENOVA_BOT_AUTH_SECRET || '').trim()
  if (authSecret.length >= 16) {
    return crypto.createHash('sha256').update(`denova_session:${authSecret}`).digest('hex')
  }
  throw new Error('SESSION_SECRET or DENOVA_BOT_AUTH_SECRET must be configured on the server.')
}

export function getWordPressAuthConfig(): { wpSiteUrl: string, authSecret: string } {
  const wpSiteUrl = (process.env.WORDPRESS_SITE_URL || 'https://denovapharmaceutical.es').replace(/\/+$/, '')
  const authSecret = (process.env.DENOVA_BOT_AUTH_SECRET || '').trim()
  return { wpSiteUrl, authSecret }
}

function sign(data: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(data).digest('base64url')
}

export function createSessionToken(user: AuthenticatedUser): string {
  const secret = getSessionSecret()
  const now = Math.floor(Date.now() / 1000)
  const payload: SessionPayload = {
    id: Number(user.id),
    username: String(user.username || ''),
    email: String(user.email || ''),
    name: String(user.name || user.username || ''),
    role: String(user.role || ''),
    roles: Array.isArray(user.roles) ? user.roles.map(String) : [String(user.role || '')],
    avatar: String(user.avatar || ''),
    iat: now,
    exp: now + SESSION_MAX_AGE_SECONDS,
  }

  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url')
  const signature = sign(encoded, secret)
  return `${encoded}.${signature}`
}

export function verifySessionToken(token?: string | null): AuthenticatedUser | null {
  if (!token || typeof token !== 'string') {
    return null
  }

  const parts = token.split('.')
  if (parts.length !== 2) {
    return null
  }

  const [encoded, providedSig] = parts
  if (!encoded || !providedSig) {
    return null
  }

  try {
    const secret = getSessionSecret()
    const expectedSig = sign(encoded, secret)
    const providedBuf = Buffer.from(providedSig)
    const expectedBuf = Buffer.from(expectedSig)

    if (providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) {
      return null
    }

    const decoded = Buffer.from(encoded, 'base64url').toString('utf-8')
    const payload = JSON.parse(decoded) as SessionPayload

    if (!payload || !payload.id || typeof payload.exp !== 'number') {
      return null
    }

    const now = Math.floor(Date.now() / 1000)
    if (payload.exp <= now) {
      return null
    }

    return {
      id: Number(payload.id),
      username: String(payload.username || ''),
      email: String(payload.email || ''),
      name: String(payload.name || payload.username || ''),
      role: String(payload.role || ''),
      roles: Array.isArray(payload.roles) ? payload.roles.map(String) : [],
      avatar: String(payload.avatar || ''),
    }
  }
  catch {
    return null
  }
}

export function getSessionFromRequest(request: NextRequest): AuthenticatedUser | null {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value
  return verifySessionToken(token)
}

export function attachSessionCookie(response: NextResponse, user: AuthenticatedUser): void {
  const token = createSessionToken(user)
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  })
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  })
}
