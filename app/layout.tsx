import type { Viewport } from 'next'
import { getLocaleOnServer } from '@/i18n/server'

import './styles/globals.css'
import './styles/markdown.scss'

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
}

const LocaleLayout = async ({
  children,
}: {
  children: React.ReactNode
}) => {
  const locale = await getLocaleOnServer()
  return (
    <html lang={locale ?? 'es'} className="h-full">
      <body className="h-full overflow-hidden">
        <div className="w-full h-full overflow-hidden">
          {children}
        </div>
      </body>
    </html>
  )
}

export default LocaleLayout
