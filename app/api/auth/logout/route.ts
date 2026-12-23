import { NextResponse } from 'next/server'
import { clearSessionCookie } from '@/app/api/utils/session'

export async function POST() {
  const response = NextResponse.json({
    success: true,
    message: 'Sesión cerrada correctamente.',
  })
  clearSessionCookie(response)
  return response
}
