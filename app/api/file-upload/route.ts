import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { client, requireAuth } from '@/app/api/utils/common'

export async function POST(request: NextRequest) {
  const { ctx, unauthorizedResponse } = requireAuth(request)
  if (unauthorizedResponse || !ctx) { return unauthorizedResponse! }

  try {
    const formData = await request.formData()
    const file = formData.get('file')
    if (!file) {
      return NextResponse.json({ error: 'No se recibió ningún archivo.' }, { status: 400 })
    }

    formData.append('user', ctx.user)
    const res = await client.fileUpload(formData)

    return NextResponse.json({
      id: res.data.id,
      name: res.data.name,
      size: res.data.size,
      extension: res.data.extension,
      mime_type: res.data.mime_type,
      url: res.data.source_url || '',
    }, { status: 200 })
  }
  catch (e: any) {
    const status = e?.response?.status || 500
    const message = e?.response?.data?.message || e?.message || 'Error al subir archivo a Dify.'
    return NextResponse.json({ error: message, message }, { status })
  }
}
