import type { AppInfo } from '@/types/app'

export const APP_ID = (process.env.DIFY_APP_ID || process.env.NEXT_PUBLIC_APP_ID || '').trim()
export const API_KEY = (process.env.DIFY_API_KEY || process.env.NEXT_PUBLIC_APP_KEY || '').trim()
export const API_URL = (process.env.DIFY_API_URL || process.env.NEXT_PUBLIC_API_URL || 'https://agents.elestructurador.com/v1').trim()

export const APP_INFO: AppInfo = {
  title: 'Amyet IA — Denova Pharmaceutical',
  description: 'Asistente dermocosmético inteligente de Denova Pharmaceutical',
  copyright: '© Denova Pharmaceutical',
  privacy_policy: '',
  default_language: 'es',
  disable_session_same_site: false,
}

export const isShowPrompt = false
export const promptTemplate = ''

export const API_PREFIX = '/api'

export const LOCALE_COOKIE_NAME = 'locale'

export const DEFAULT_VALUE_MAX_LEN = 48
