export interface AuthenticatedUser {
  id: number
  username: string
  email: string
  name: string
  role: string
  roles: string[]
  avatar: string
}

export type AccentColorId = 'blue' | 'emerald' | 'purple' | 'rose' | 'amber' | 'cyan'
export type FontSizeId = 'sm' | 'base' | 'lg'
export type BubbleStyleId = 'modern' | 'glass' | 'minimal'

export interface UserPreferences {
  accentColor: AccentColorId
  darkMode: boolean
  fontSize: FontSizeId
  bubbleStyle: BubbleStyleId
  speechRate: number
  sendOnEnter: boolean
  userName: string
  userRole: string
  clinicName: string
  userAvatar: string
  updatedAt?: number
}

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  accentColor: 'blue',
  darkMode: false,
  fontSize: 'base',
  bubbleStyle: 'modern',
  speechRate: 1.0,
  sendOnEnter: true,
  userName: '',
  userRole: '',
  clinicName: 'Denova Pharmaceutical',
  userAvatar: '',
}

export const ROLE_LABELS: Record<string, string> = {
  administrator: 'Administrador',
  editor: 'Editor',
  shop_manager: 'Gestor de Tienda',
}

export function getRoleDisplayName(role?: string): string {
  if (!role) { return 'Equipo Denova' }
  return ROLE_LABELS[role] || role.replace(/^um_/, '').replace(/_/g, ' ')
}
