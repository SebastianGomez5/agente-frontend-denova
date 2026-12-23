'use client'

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import {
  Mic,
  MicOff,
  Paperclip,
  Globe,
  Moon,
  Sun,
  Plus,
  Search,
  Trash2,
  Volume2,
  VolumeX,
  Check,
  Copy,
  X,
  ChevronDown,
  FileText,
  RefreshCw,
  Headphones,
  Package,
  Calendar,
  Activity,
  Droplet,
  Square,
  UploadCloud,
  Send,
  Palette,
  Camera,
  User,
  Sparkles,
  SlidersHorizontal,
  RotateCcw,
  CheckCircle2,
  LogOut,
  Pencil,
  Loader2,
  Download,
  ShieldCheck,
  Menu,
} from 'lucide-react'
import produce, { setAutoFreeze } from 'immer'
import { useGetState } from 'ahooks'
import useConversation from '@/hooks/use-conversation'
import Toast from '@/app/components/base/toast'
import {
  fetchAppParams,
  fetchChatList,
  fetchConversations,
  generationConversationName,
  renameConversation,
  sendChatMessage,
  delConversation,
} from '@/service'
import { upload } from '@/service/base'
import type { ChatItem, ConversationItem, VisionFile } from '@/types/app'
import { TransferMethod } from '@/types/app'
import { APP_ID, APP_INFO } from '@/config'
import type { AccentColorId, AuthenticatedUser, BubbleStyleId, FontSizeId, UserPreferences } from '@/config/auth'
import { DEFAULT_USER_PREFERENCES, getRoleDisplayName } from '@/config/auth'
import { Markdown } from '@/app/components/base/markdown'
import ImageGallery from '@/app/components/base/image-gallery'
import LoginView from '@/app/components/auth/login-view'
import VoiceModal from '@/app/components/voice/voice-modal'
import { cleanTextForSpeech, compressAvatarToDataUrl, removeDuplicateResponse } from '@/utils/voice'

export interface IMainProps {
  params?: any
}

interface AttachedFileItem {
  localId: string
  id?: string
  name: string
  size?: number
  type: 'image' | 'document' | 'audio' | 'video' | 'url'
  file?: File
  url?: string
  previewUrl?: string
  uploading?: boolean
  error?: boolean
}

const COLOR_THEMES: Record<AccentColorId, {
  id: AccentColorId
  name: string
  color: string
  accentClass: string
  bgClass: string
  bgHoverClass: string
  borderClass: string
  gradientClass: string
  ringClass: string
  lightBg: string
  shadowClass: string
}> = {
  blue: {
    id: 'blue',
    name: 'Azul Denova',
    color: '#0062D2',
    accentClass: 'text-[#0062D2] dark:text-[#38BDF8]',
    bgClass: 'bg-[#0062D2]',
    bgHoverClass: 'hover:bg-[#0052B4]',
    borderClass: 'border-[#0062D2]',
    gradientClass: 'from-[#0062D2] to-[#00B4D8]',
    ringClass: 'ring-[#0062D2]',
    lightBg: 'bg-blue-50 dark:bg-blue-950/40 text-[#0062D2] dark:text-[#38BDF8]',
    shadowClass: 'shadow-[#0062D2]/25',
  },
  emerald: {
    id: 'emerald',
    name: 'Esmeralda Spa',
    color: '#059669',
    accentClass: 'text-[#059669] dark:text-[#34D399]',
    bgClass: 'bg-[#059669]',
    bgHoverClass: 'hover:bg-[#047857]',
    borderClass: 'border-[#059669]',
    gradientClass: 'from-[#059669] to-[#10B981]',
    ringClass: 'ring-[#059669]',
    lightBg: 'bg-emerald-50 dark:bg-emerald-950/40 text-[#059669] dark:text-[#34D399]',
    shadowClass: 'shadow-emerald-600/25',
  },
  cyan: {
    id: 'cyan',
    name: 'Cyan Clínico',
    color: '#0891B2',
    accentClass: 'text-[#0891B2] dark:text-[#22D3EE]',
    bgClass: 'bg-[#0891B2]',
    bgHoverClass: 'hover:bg-[#0E7490]',
    borderClass: 'border-[#0891B2]',
    gradientClass: 'from-[#0891B2] to-[#06B6D4]',
    ringClass: 'ring-[#0891B2]',
    lightBg: 'bg-cyan-50 dark:bg-cyan-950/40 text-[#0891B2] dark:text-[#22D3EE]',
    shadowClass: 'shadow-cyan-600/25',
  },
  purple: {
    id: 'purple',
    name: 'Violeta Estético',
    color: '#7C3AED',
    accentClass: 'text-[#7C3AED] dark:text-[#C084FC]',
    bgClass: 'bg-[#7C3AED]',
    bgHoverClass: 'hover:bg-[#6D28D9]',
    borderClass: 'border-[#7C3AED]',
    gradientClass: 'from-[#7C3AED] to-[#A855F7]',
    ringClass: 'ring-[#7C3AED]',
    lightBg: 'bg-purple-50 dark:bg-purple-950/40 text-[#7C3AED] dark:text-[#C084FC]',
    shadowClass: 'shadow-purple-600/25',
  },
  rose: {
    id: 'rose',
    name: 'Rosa Glow',
    color: '#E11D48',
    accentClass: 'text-[#E11D48] dark:text-[#FB7185]',
    bgClass: 'bg-[#E11D48]',
    bgHoverClass: 'hover:bg-[#BE123C]',
    borderClass: 'border-[#E11D48]',
    gradientClass: 'from-[#E11D48] to-[#FB7185]',
    ringClass: 'ring-[#E11D48]',
    lightBg: 'bg-rose-50 dark:bg-rose-950/40 text-[#E11D48] dark:text-[#FB7185]',
    shadowClass: 'shadow-rose-600/25',
  },
  amber: {
    id: 'amber',
    name: 'Oro Champagne',
    color: '#D97706',
    accentClass: 'text-[#D97706] dark:text-[#FBBF24]',
    bgClass: 'bg-[#D97706]',
    bgHoverClass: 'hover:bg-[#B45309]',
    borderClass: 'border-[#D97706]',
    gradientClass: 'from-[#D97706] to-[#F59E0B]',
    ringClass: 'ring-[#D97706]',
    lightBg: 'bg-amber-50 dark:bg-amber-950/40 text-[#D97706] dark:text-[#FBBF24]',
    shadowClass: 'shadow-amber-600/25',
  },
}

const PRESET_AVATARS = [
  { id: 'default', name: 'Original', src: '/images/user-avatar.png' },
  { id: 'doctor_f', name: 'Especialista', src: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=150&auto=format&fit=crop&q=80' },
  { id: 'doctor_m', name: 'Dermatólogo', src: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=150&auto=format&fit=crop&q=80' },
  { id: 'aesthetic', name: 'Cosmiatría', src: 'https://images.unsplash.com/photo-1594824813580-b749be9d4a45?w=150&auto=format&fit=crop&q=80' },
  { id: 'denova', name: 'Denova', src: '/images/denova-logo.png' },
]

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) { return '' }
  if (bytes < 1024) { return `${bytes} B` }
  if (bytes < 1024 * 1024) { return `${(bytes / 1024).toFixed(1)} KB` }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function formatMessageTime(createdAt?: number): string {
  if (!createdAt) {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }
  const date = new Date(createdAt > 1e11 ? createdAt : createdAt * 1000)
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function getFileType(fileName: string, mimeType = ''): 'image' | 'document' | 'audio' | 'video' {
  const ext = (fileName.split('.').pop() || '').toUpperCase()
  const imageExts = ['JPG', 'JPEG', 'PNG', 'GIF', 'WEBP', 'SVG']
  const docExts = ['TXT', 'MD', 'MDX', 'MARKDOWN', 'PDF', 'HTML', 'XLSX', 'XLS', 'DOC', 'DOCX', 'CSV', 'EML', 'MSG', 'PPTX', 'PPT', 'XML', 'EPUB', 'JSON']
  const audioExts = ['MP3', 'M4A', 'WAV', 'AMR', 'MPGA', 'OGG']
  const videoExts = ['MP4', 'MOV', 'MPEG', 'WEBM']

  if (imageExts.includes(ext) || mimeType.startsWith('image/')) { return 'image' }
  if (docExts.includes(ext) || mimeType.includes('pdf') || mimeType.includes('text') || mimeType.includes('officedocument') || mimeType.includes('msword') || mimeType.includes('spreadsheet')) { return 'document' }
  if (audioExts.includes(ext) || mimeType.startsWith('audio/')) { return 'audio' }
  if (videoExts.includes(ext) || mimeType.startsWith('video/')) { return 'video' }
  return 'document'
}

export default function AmyetChatApp({ params: _params }: IMainProps = {}) {
  // --- Autenticación WordPress ---
  const [currentUser, setCurrentUser] = useState<AuthenticatedUser | null>(null)
  const [authChecking, setAuthChecking] = useState(true)
  const [savingPreferences, setSavingPreferences] = useState(false)

  // --- Estados de Tema y UI ---
  const [darkMode, setDarkMode] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  // --- Renombrado Inline de Conversaciones ---
  const [editingConvId, setEditingConvId] = useState<string | null>(null)
  const [editingConvName, setEditingConvName] = useState('')

  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth >= 768) {
      setSidebarOpen(true)
    }
  }, [])

  // --- Modales y Overlays ---
  const [showSettings, setShowSettings] = useState(false)
  const [activeSettingsTab, setActiveSettingsTab] = useState<'visual' | 'profile' | 'system'>('visual')
  const [showVoiceOrb, setShowVoiceOrb] = useState(false)
  const [showUrlModal, setShowUrlModal] = useState(false)
  const [showSkillDropdown, setShowSkillDropdown] = useState(false)
  const [showDocModal, setShowDocModal] = useState(false)

  // --- Perfil y Preferencias Sincronizadas ---
  const [userProfile, setUserProfile] = useState({
    name: 'Equipo Denova',
    role: 'Profesional Verificado',
    avatar: '/images/user-avatar.png',
  })

  const [visualSettings, setVisualSettings] = useState<{
    accentColor: AccentColorId
    fontSize: FontSizeId
    bubbleStyle: BubbleStyleId
    sendOnEnter: boolean
  }>({
    accentColor: 'blue',
    fontSize: 'base',
    bubbleStyle: 'modern',
    sendOnEnter: true,
  })

  const [config, setConfig] = useState({
    clinicName: 'Denova Pharmaceutical',
    speechRate: 1.0,
  })

  const currentTheme = COLOR_THEMES[visualSettings.accentColor] || COLOR_THEMES.blue

  // --- Aplicar preferencias combinadas (WordPress + localStorage) ---
  const applyUserAndPreferences = useCallback((user: AuthenticatedUser, serverPrefs?: Partial<UserPreferences> | null) => {
    let localPrefs: Partial<UserPreferences> = {}
    if (typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem(`denova_prefs_wp_${user.id}`)
        if (cached) {
          localPrefs = JSON.parse(cached)
        }
      }
      catch {
        // ignore
      }
    }

    const merged: UserPreferences = {
      ...DEFAULT_USER_PREFERENCES,
      ...localPrefs,
      ...(serverPrefs && Object.keys(serverPrefs).length > 0 ? serverPrefs : {}),
    }

    setDarkMode(Boolean(merged.darkMode))
    setVisualSettings({
      accentColor: (COLOR_THEMES[merged.accentColor] ? merged.accentColor : 'blue'),
      fontSize: merged.fontSize || 'base',
      bubbleStyle: merged.bubbleStyle || 'modern',
      sendOnEnter: merged.sendOnEnter !== undefined ? Boolean(merged.sendOnEnter) : true,
    })
    setConfig({
      clinicName: merged.clinicName || 'Denova Pharmaceutical',
      speechRate: typeof merged.speechRate === 'number' ? merged.speechRate : 1.0,
    })
    setUserProfile({
      name: merged.userName || user.name || user.username,
      role: merged.userRole || getRoleDisplayName(user.role),
      avatar: merged.userAvatar || user.avatar || '/images/user-avatar.png',
    })

    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(`denova_prefs_wp_${user.id}`, JSON.stringify(merged))
      }
      catch {
        // ignore
      }
    }
  }, [])

  // --- Guardar preferencias en localStorage + WordPress user_meta ---
  const persistPreferencesToServer = useCallback(async (override?: Partial<UserPreferences>, showToast = true) => {
    if (!currentUser) { return }

    const payload: UserPreferences = {
      accentColor: override?.accentColor ?? visualSettings.accentColor,
      darkMode: override?.darkMode ?? darkMode,
      fontSize: override?.fontSize ?? visualSettings.fontSize,
      bubbleStyle: override?.bubbleStyle ?? visualSettings.bubbleStyle,
      sendOnEnter: override?.sendOnEnter ?? visualSettings.sendOnEnter,
      speechRate: override?.speechRate ?? config.speechRate,
      clinicName: override?.clinicName ?? config.clinicName,
      userName: override?.userName ?? userProfile.name,
      userRole: override?.userRole ?? userProfile.role,
      userAvatar: override?.userAvatar ?? userProfile.avatar,
    }

    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(`denova_prefs_wp_${currentUser.id}`, JSON.stringify(payload))
      }
      catch {
        // ignore
      }
    }

    setSavingPreferences(true)
    try {
      const res = await fetch('/api/auth/preferences', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ preferences: payload }),
      })

      if (showToast) {
        if (res.ok) {
          Toast.notify({ type: 'success', message: 'Personalización guardada y sincronizada en tu cuenta.' })
        }
        else {
          Toast.notify({ type: 'warning', message: 'Guardado localmente (no se pudo sincronizar con WordPress).' })
        }
      }
    }
    catch {
      if (showToast) {
        Toast.notify({ type: 'warning', message: 'Guardado localmente (sin conexión con WordPress).' })
      }
    }
    finally {
      setSavingPreferences(false)
    }
  }, [currentUser, visualSettings, darkMode, config, userProfile])

  const handleSavePreferences = async () => {
    await persistPreferencesToServer(undefined, true)
    setShowSettings(false)
  }

  const handleToggleDarkMode = () => {
    const next = !darkMode
    setDarkMode(next)
    if (currentUser) {
      persistPreferencesToServer({ darkMode: next }, false)
    }
  }

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) { return }

    if (file.size > 10 * 1024 * 1024) {
      Toast.notify({ type: 'warning', message: 'La imagen debe ser menor a 10 MB.' })
      return
    }

    try {
      const compressedDataUrl = await compressAvatarToDataUrl(file, 256, 0.82)
      setUserProfile(prev => ({ ...prev, avatar: compressedDataUrl }))
      Toast.notify({ type: 'success', message: 'Foto lista. Pulsa "Guardar y Aplicar" para sincronizarla.' })
    }
    catch {
      Toast.notify({ type: 'error', message: 'No se pudo procesar la imagen seleccionada.' })
    }
  }

  // --- Verificar sesión activa al cargar ---
  useEffect(() => {
    ;(async () => {
      try {
        const res = await fetch('/api/auth/me', { credentials: 'include', cache: 'no-store' })
        const data = await res.json().catch(() => null)
        if (res.ok && data?.authenticated && data?.user) {
          setCurrentUser(data.user)
          applyUserAndPreferences(data.user, data.preferences)
        }
      }
      catch {
        // stay logged out
      }
      finally {
        setAuthChecking(false)
      }
    })()
  }, [applyUserAndPreferences])

  const handleLoginSuccess = (user: AuthenticatedUser, preferences?: Partial<UserPreferences>) => {
    setCurrentUser(user)
    applyUserAndPreferences(user, preferences)
    Toast.notify({ type: 'success', message: `Bienvenido/a, ${user.name || user.username}.` })
  }

  // --- Habilidades Operativas ---
  const skills = [
    {
      id: 'protocols',
      name: 'Generador de Protocolos y Fichas',
      desc: 'Protocolos de cabina, consentimiento y pautas domiciliarias',
      icon: Activity,
      badge: 'Cabina / Clínica',
    },
    {
      id: 'vademecum',
      name: 'Vademécum & Activos Denova',
      desc: 'Formulación, pH, combinaciones de ampollas e indicaciones',
      icon: Droplet,
      badge: 'Fórmulas',
    },
    {
      id: 'orders',
      name: 'Gestor de Pedidos y Stock B2B',
      desc: 'Consulta de stock clínico, reposición y pedidos en tienda',
      icon: Package,
      badge: 'WooCommerce',
    },
    {
      id: 'crm_agenda',
      name: 'Historial Estético & Citas',
      desc: 'Seguimiento de sesiones, fotos antes/después y agenda',
      icon: Calendar,
      badge: 'Fluent Hub',
    },
  ]
  const [selectedSkill, setSelectedSkill] = useState(skills[0])

  const documentTemplates = [
    {
      id: 'doc_protocol',
      title: 'Protocolo de Tratamiento en Cabina',
      tag: 'Técnico / Cabina',
      desc: 'Estructura paso a paso: higienización, cóctel de activos (viales), aparatología (microneedling/electroporación) y sellado.',
      prompt: 'Genera un protocolo clínico detallado paso a paso para tratamiento facial reafirmante utilizando viales Denova Bio-Glutathione y Factor de Crecimiento EGF.',
    },
    {
      id: 'doc_homecare',
      title: 'Pauta de Cuidado Domiciliario para Paciente',
      tag: 'Paciente / Venta',
      desc: 'Recomendación personalizada de productos de mantenimiento en casa, rutina mañana/noche y precauciones solares.',
      prompt: 'Redacta una guía de recomendación domiciliaria clara y estética para entregar a un paciente tras una sesión de renovación dérmica Denova.',
    },
    {
      id: 'doc_order_quote',
      title: 'Presupuesto y Pedido Profesional B2B',
      tag: 'Comercial / Stock',
      desc: 'Cálculo de coste por sesión, rentabilidad de cabina y lista de reposición de cajas y ampollas con precios profesionales.',
      prompt: 'Prepara una orden de reposición profesional y desglose de coste por sesión para 10 tratamientos completos con la línea Hidrofilter y ampollas Denova.',
    },
  ]

  // --- Dify Chat & Conversation State ---
  const {
    conversationList,
    setConversationList,
    currConversationId,
    setCurrConversationId,
    isNewConversation,
    currConversationInfo,
    resetNewConversationInputs,
  } = useConversation()

  const [chatList, setChatList, getChatList] = useGetState<ChatItem[]>([])
  const [isResponding, setIsResponding] = useState(false)
  const [inited, setInited] = useState(false)
  const [openingStatement, setOpeningStatement] = useState('')
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([])
  const [conversationIdChangeBecauseOfNew, setConversationIdChangeBecauseOfNew] = useGetState(false)

  // --- Estados de Entrada y Voz ---
  const [inputText, setInputText] = useState('')
  const [attachedFiles, setAttachedFiles] = useState<AttachedFileItem[]>([])
  const [isRecordingAudio, setIsRecordingAudio] = useState(false)
  const [isSpeakingMessageId, setIsSpeakingMessageId] = useState<string | null>(null)
  const [urlInput, setUrlInput] = useState('')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)

  const dragCounterRef = useRef(0)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const recognitionRef = useRef<any>(null)
  const dictationBaseRef = useRef('')
  const ttsResumeIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const abortControllerRef = useRef<AbortController | null>(null)

  const createNewChat = useCallback((customOpening?: string, customQuestions?: string[]) => {
    setCurrConversationId('-1', APP_ID, false)
    setConversationIdChangeBecauseOfNew(true)
    resetNewConversationInputs()
    const welcomeText = customOpening || openingStatement || '✨ **Bienvenido/a a Amyet IA**, tu asistente dermocosmético de **Denova Pharmaceutical**.\n\n¿En qué protocolo, diagnóstico o formulación trabajamos hoy?'
    setChatList([
      {
        id: 'welcome',
        content: welcomeText,
        isAnswer: true,
        created_at: Math.floor(Date.now() / 1000),
        suggestedQuestions: customQuestions || suggestedQuestions,
      },
    ])
  }, [openingStatement, suggestedQuestions, setCurrConversationId, setConversationIdChangeBecauseOfNew, resetNewConversationInputs, setChatList])

  const stopSpeaking = useCallback(() => {
    if (ttsResumeIntervalRef.current) {
      clearInterval(ttsResumeIntervalRef.current)
      ttsResumeIntervalRef.current = null
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel()
      }
      catch {
        // ignore
      }
    }
    setIsSpeakingMessageId(null)
  }, [])

  const handleLogout = async () => {
    stopSpeaking()
    if (isRecordingAudio && recognitionRef.current) {
      try { recognitionRef.current.stop() }
      catch { /* ignore */ }
      setIsRecordingAudio(false)
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
    }
    catch {
      // ignore
    }
    setCurrentUser(null)
    setInited(false)
    setConversationList([])
    setChatList([])
    setCurrConversationId('-1', APP_ID, false)
    setAttachedFiles([])
    setInputText('')
    Toast.notify({ type: 'info', message: 'Has cerrado sesión correctamente.' })
  }

  // --- Drag & Drop y Pegar (Ctrl+V) ---
  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    dragCounterRef.current += 1
    if (e.dataTransfer?.items && e.dataTransfer.items.length > 0) {
      setIsDragging(true)
    }
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    dragCounterRef.current -= 1
    if (dragCounterRef.current <= 0) {
      dragCounterRef.current = 0
      setIsDragging(false)
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
    dragCounterRef.current = 0

    if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
      const droppedFiles = Array.from(e.dataTransfer.files)
      droppedFiles.forEach(handleFileUpload)
      e.dataTransfer.clearData()
    }
  }

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    if (e.clipboardData?.files && e.clipboardData.files.length > 0) {
      const pastedFiles = Array.from(e.clipboardData.files)
      pastedFiles.forEach(handleFileUpload)
    }
  }

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatList, isResponding])

  useEffect(() => {
    if (APP_INFO?.title) {
      document.title = APP_INFO.title
    }
  }, [])

  useEffect(() => {
    setAutoFreeze(false)
    return () => {
      setAutoFreeze(true)
    }
  }, [])

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark')
    }
    else {
      document.documentElement.classList.remove('dark')
    }
  }, [darkMode])

  // --- Inicialización de Dify una vez autenticado con WordPress ---
  useEffect(() => {
    if (!currentUser) { return }

    let cancelled = false
    setInited(false)

    ;(async () => {
      try {
        const [appParams, conversationsRes]: any = await Promise.all([
          fetchAppParams().catch(() => ({})),
          fetchConversations().catch(() => ({ data: [] })),
        ])

        if (cancelled) { return }

        const { opening_statement = '', suggested_questions: appSuggested = [] } = appParams || {}
        setOpeningStatement(opening_statement)
        setSuggestedQuestions(Array.isArray(appSuggested) ? appSuggested : [])

        const conversations: ConversationItem[] = Array.isArray(conversationsRes?.data)
          ? conversationsRes.data
          : []
        setConversationList(conversations)

        if (conversations.length > 0) {
          setConversationIdChangeBecauseOfNew(false)
          setCurrConversationId(conversations[0].id, APP_ID, false)
        }
        else {
          createNewChat(
            opening_statement || '✨ **Bienvenido/a a Amyet IA**, tu asistente dermocosmético de **Denova Pharmaceutical**.\n\n¿En qué protocolo, diagnóstico o formulación trabajamos hoy?',
            Array.isArray(appSuggested) && appSuggested.length > 0
              ? appSuggested
              : [
                '¿Cuál es la combinación de ampollas para luminosidad y redensificación?',
                'Revisa si tenemos stock de Hidrofilter en el almacén de España.',
                'Genera un protocolo de cabina con Bio-Glutathione y EGF.',
              ],
          )
        }

        setInited(true)
      }
      catch (e) {
        if (cancelled) { return }
        console.error('Error initializing Dify app:', e)
        createNewChat()
        setInited(true)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [currentUser])

  // --- Cargar historial completo al cambiar de conversación ---
  useEffect(() => {
    if (!inited || !currentUser) { return }

    if (!isNewConversation && !conversationIdChangeBecauseOfNew && !isResponding) {
      fetchChatList(currConversationId)
        .then((res: any) => {
          const data = Array.isArray(res?.data) ? res.data : []
          const newChatList: ChatItem[] = []

          if (openingStatement) {
            newChatList.push({
              id: 'opening-statement',
              content: openingStatement,
              isAnswer: true,
              suggestedQuestions,
            })
          }

          let localSavedFiles: any[] = []
          try {
            if (typeof window !== 'undefined') {
              const savedStr = localStorage.getItem(`denova_files_${currConversationId}`)
              localSavedFiles = savedStr ? JSON.parse(savedStr) : []
            }
          }
          catch {
            // ignore
          }

          data.forEach((item: any) => {
            let userFiles: VisionFile[] = item.message_files?.filter((file: any) => file.belongs_to === 'user') || []
            if (userFiles.length === 0 && localSavedFiles.length > 0) {
              const matched = localSavedFiles.find((rec: any) => rec.query === (item.query || '').trim())
              if (matched && Array.isArray(matched.files) && matched.files.length > 0) {
                userFiles = matched.files
              }
            }

            newChatList.push({
              id: `question-${item.id}`,
              content: item.query,
              isAnswer: false,
              created_at: item.created_at,
              message_files: userFiles,
            })
            newChatList.push({
              id: item.id,
              content: item.answer,
              agent_thoughts: item.agent_thoughts,
              feedback: item.feedback,
              isAnswer: true,
              created_at: item.created_at,
              message_files: item.message_files?.filter((file: any) => file.belongs_to === 'assistant') || [],
            })
          })
          setChatList(newChatList)
        })
        .catch((err) => {
          console.warn('Could not fetch chat history:', err)
        })
    }
  }, [currConversationId, inited, currentUser])

  // --- Dictado por Voz (STT) en el Input ---
  useEffect(() => {
    if (typeof window === 'undefined') { return }
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRecognition) { return }

    const recognition = new SpeechRecognition()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = 'es-ES'

    recognition.onresult = (event: any) => {
      let transcript = ''
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript
      }
      const prefix = dictationBaseRef.current ? `${dictationBaseRef.current} ` : ''
      setInputText(`${prefix}${transcript}`.trimStart())
    }

    recognition.onerror = () => setIsRecordingAudio(false)
    recognition.onend = () => setIsRecordingAudio(false)
    recognitionRef.current = recognition

    return () => {
      try { recognition.abort() }
      catch { /* ignore */ }
    }
  }, [])

  const toggleSpeechRecognition = () => {
    if (!recognitionRef.current) {
      Toast.notify({ type: 'warning', message: 'Tu navegador no soporta dictado de voz nativo. Usa Chrome o Edge.' })
      return
    }

    if (isRecordingAudio) {
      recognitionRef.current.stop()
      setIsRecordingAudio(false)
    }
    else {
      dictationBaseRef.current = inputText.trim()
      try {
        recognitionRef.current.start()
        setIsRecordingAudio(true)
      }
      catch {
        setIsRecordingAudio(false)
      }
    }
  }

  // --- Texto a Voz (TTS) por mensaje ---
  const speakText = (text: string, messageId: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      Toast.notify({ type: 'warning', message: 'Tu navegador no soporta lectura en voz alta.' })
      return
    }

    if (isSpeakingMessageId === messageId) {
      stopSpeaking()
      return
    }

    stopSpeaking()

    const cleanText = cleanTextForSpeech(removeDuplicateResponse(text))
    if (!cleanText) { return }

    try {
      window.speechSynthesis.resume()
    }
    catch {
      // ignore
    }

    const utterance = new SpeechSynthesisUtterance(cleanText)
    utterance.lang = 'es-ES'
    utterance.rate = config.speechRate || 1.0

    const voices = window.speechSynthesis.getVoices()
    const spanishVoices = voices.filter(v => v.lang.toLowerCase().startsWith('es'))
    const preferredVoice = spanishVoices.find(v => /monica|paulina|sabina|lucia|elena|sofia|helena|laura|paloma|elvira/i.test(v.name)) || spanishVoices[0]
    if (preferredVoice) {
      utterance.voice = preferredVoice
    }

    ttsResumeIntervalRef.current = setInterval(() => {
      if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
        window.speechSynthesis.pause()
        window.speechSynthesis.resume()
      }
    }, 4500)

    const onFinish = () => {
      if (ttsResumeIntervalRef.current) {
        clearInterval(ttsResumeIntervalRef.current)
        ttsResumeIntervalRef.current = null
      }
      setIsSpeakingMessageId(null)
    }

    utterance.onend = onFinish
    utterance.onerror = onFinish

    setIsSpeakingMessageId(messageId)
    window.speechSynthesis.speak(utterance)
  }

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handleDeleteConversation = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    try {
      if (id !== '-1') {
        await delConversation(id)
      }
    }
    catch (err) {
      console.warn('Delete conversation warning:', err)
    }

    const updated = conversationList.filter(c => c.id !== id)
    setConversationList(updated)
    if (currConversationId === id) {
      if (updated.length > 0) {
        setConversationIdChangeBecauseOfNew(false)
        setCurrConversationId(updated[0].id, APP_ID, false)
      }
      else {
        createNewChat()
      }
    }
    Toast.notify({ type: 'success', message: 'Consulta eliminada.' })
  }

  const startEditingConversation = (e: React.MouseEvent, chat: ConversationItem) => {
    e.stopPropagation()
    setEditingConvId(chat.id)
    setEditingConvName(chat.name || '')
  }

  const saveEditingConversation = async (e?: React.MouseEvent | React.FormEvent) => {
    e?.stopPropagation()
    if (!editingConvId) { return }
    const trimmed = editingConvName.trim()
    const targetId = editingConvId
    setEditingConvId(null)
    setEditingConvName('')
    if (!trimmed) { return }

    setConversationList(prev => prev.map(c => c.id === targetId ? { ...c, name: trimmed } : c))
    if (targetId !== '-1') {
      try {
        await renameConversation(targetId, trimmed)
      }
      catch {
        // ignore
      }
    }
    Toast.notify({ type: 'success', message: 'Consulta renombrada.' })
  }

  // --- Subir imágenes y documentos a Dify ---
  const handleFileUpload = (file: File) => {
    const localId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const detectedType = getFileType(file.name, file.type)
    const previewUrl = detectedType === 'image' ? URL.createObjectURL(file) : undefined

    const tempFile: AttachedFileItem = {
      localId,
      name: file.name,
      size: file.size,
      type: detectedType,
      file,
      previewUrl,
      uploading: true,
    }
    setAttachedFiles(prev => [...prev, tempFile])

    const formData = new FormData()
    formData.append('file', file)

    upload({
      xhr: new XMLHttpRequest(),
      data: formData,
      onprogress: () => {},
    })
      .then((res: any) => {
        const uploadedId = res?.id || res?.upload_file_id
        if (!uploadedId) {
          throw new Error('No se recibió el ID del archivo subido.')
        }
        setAttachedFiles(prev =>
          prev.map(f => (f.localId === localId
            ? {
              ...f,
              id: String(uploadedId),
              url: res?.url || previewUrl || '',
              uploading: false,
              error: false,
            }
            : f)),
        )
      })
      .catch(() => {
        Toast.notify({ type: 'error', message: `Error al subir "${file.name}" a Dify.` })
        setAttachedFiles(prev =>
          prev.map(f => (f.localId === localId ? { ...f, uploading: false, error: true } : f)),
        )
      })
  }

  const removeAttachedFile = (localId: string) => {
    setAttachedFiles((prev) => {
      const target = prev.find(f => f.localId === localId)
      if (target?.previewUrl && target.previewUrl.startsWith('blob:')) {
        try { URL.revokeObjectURL(target.previewUrl) }
        catch { /* ignore */ }
      }
      return prev.filter(f => f.localId !== localId)
    })
  }

  const handleStopResponding = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }
    setIsResponding(false)
  }

  // --- Enviar mensaje a Dify Agent (compatible con texto, archivos y VoiceModal) ---
  const handleSendMessage = async (
    customText?: string,
    voiceCallbacks?: {
      onChunk?: (chunk: string) => void
      onComplete?: (fullText: string) => void
      onError?: (err: any) => void
      onThought?: (status: string) => void
    },
  ) => {
    const textToSend = customText !== undefined ? customText : inputText
    const validFiles = attachedFiles.filter(f => !f.error)

    if ((!textToSend.trim() && validFiles.length === 0) || isResponding) { return }

    if (validFiles.some(f => f.uploading)) {
      Toast.notify({ type: 'warning', message: 'Espera a que terminen de subirse los archivos.' })
      return
    }

    if (isRecordingAudio && recognitionRef.current) {
      try { recognitionRef.current.stop() }
      catch { /* ignore */ }
      setIsRecordingAudio(false)
    }

    const messageQuery = textToSend.trim() || 'Analiza los archivos adjuntos.'
    if (customText === undefined) {
      setInputText('')
    }

    const uiFiles: VisionFile[] = validFiles
      .map((f): VisionFile | null => {
        if (f.type === 'url' && f.url) {
          return {
            type: 'document',
            transfer_method: TransferMethod.remote_url,
            url: f.url,
            upload_file_id: '',
            name: f.name,
            belongs_to: 'user',
          }
        }
        if (f.id) {
          return {
            type: f.type,
            transfer_method: TransferMethod.local_file,
            url: f.previewUrl || f.url || '',
            upload_file_id: f.id,
            name: f.name,
            size: f.size,
            belongs_to: 'user',
          }
        }
        return null
      })
      .filter((f): f is VisionFile => !!f)

    const difyFilesPayload = uiFiles.map((f) => {
      if (f.transfer_method === TransferMethod.local_file) {
        return {
          type: f.type,
          transfer_method: TransferMethod.local_file,
          upload_file_id: f.upload_file_id,
        }
      }
      return {
        type: f.type,
        transfer_method: TransferMethod.remote_url,
        url: f.url,
      }
    })

    setAttachedFiles([])

    const nowTs = Math.floor(Date.now() / 1000)
    const questionId = `question-${Date.now()}`
    const questionItem: ChatItem = {
      id: questionId,
      content: messageQuery,
      isAnswer: false,
      created_at: nowTs,
      message_files: uiFiles,
    }

    const placeholderAnswerId = `answer-placeholder-${Date.now()}`
    const placeholderAnswerItem: ChatItem = {
      id: placeholderAnswerId,
      content: '',
      isAnswer: true,
      created_at: nowTs,
    }

    setChatList([...getChatList(), questionItem, placeholderAnswerItem])
    setIsResponding(true)

    if (!isNewConversation && currConversationId && currConversationId !== '-1') {
      setConversationList((prev) => {
        const idx = prev.findIndex(c => c.id === currConversationId)
        if (idx > 0) {
          const target = { ...prev[idx], updated_at: nowTs }
          return [target, ...prev.filter((_, i) => i !== idx)]
        }
        return prev
      })
    }

    if (uiFiles.length > 0 && typeof window !== 'undefined') {
      try {
        const fileRecord = {
          query: messageQuery,
          files: uiFiles.map(f => ({
            type: f.type,
            name: f.name || 'Archivo adjunto',
            size: f.size,
            url: f.url && !f.url.startsWith('blob:') ? f.url : '',
            upload_file_id: f.upload_file_id,
            transfer_method: f.transfer_method,
            belongs_to: 'user',
          })),
        }
        if (!isNewConversation && currConversationId && currConversationId !== '-1') {
          const key = `denova_files_${currConversationId}`
          const existing = JSON.parse(localStorage.getItem(key) || '[]')
          existing.push(fileRecord)
          localStorage.setItem(key, JSON.stringify(existing.slice(-30)))
        }
        else {
          localStorage.setItem('denova_pending_files', JSON.stringify(fileRecord))
        }
      }
      catch {
        // ignore
      }
    }

    const responseItem: ChatItem = {
      id: `${Date.now()}`,
      content: '',
      agent_thoughts: [],
      message_files: [],
      isAnswer: true,
      created_at: nowTs,
    }

    let tempNewConversationId = ''
    let hasSetResponseId = false

    const sendData = {
      inputs: {},
      query: messageQuery,
      conversation_id: isNewConversation ? null : currConversationId,
      files: difyFilesPayload.length > 0 ? difyFilesPayload : undefined,
    }

    sendChatMessage(sendData, {
      getAbortController: (abortCtrl) => {
        abortControllerRef.current = abortCtrl
      },
      onData: (chunk: string, isFirstMessage: boolean, { conversationId: newConvId, messageId }: any) => {
        responseItem.content += chunk
        voiceCallbacks?.onChunk?.(chunk)

        if (messageId && !hasSetResponseId) {
          responseItem.id = messageId
          hasSetResponseId = true
        }
        if (isFirstMessage && newConvId) {
          tempNewConversationId = newConvId
        }

        const newList = produce(
          getChatList().filter(item => item.id !== responseItem.id && item.id !== placeholderAnswerId),
          (draft) => {
            if (!draft.find(item => item.id === questionId)) { draft.push(questionItem) }
            draft.push({ ...responseItem })
          },
        )
        setChatList(newList)
      },
      onThought: (thought: any) => {
        if (thought.message_id && !hasSetResponseId) {
          responseItem.id = thought.message_id
          hasSetResponseId = true
        }
        if (thought.tool) {
          voiceCallbacks?.onThought?.(`Usando herramienta ${thought.tool}...`)
        }
        if (!responseItem.agent_thoughts || responseItem.agent_thoughts.length === 0) {
          responseItem.agent_thoughts = [thought]
        }
        else {
          const lastIdx = responseItem.agent_thoughts.length - 1
          if (responseItem.agent_thoughts[lastIdx].id === thought.id) {
            responseItem.agent_thoughts[lastIdx] = thought
          }
          else {
            responseItem.agent_thoughts.push(thought)
          }
        }

        const newList = produce(
          getChatList().filter(item => item.id !== responseItem.id && item.id !== placeholderAnswerId),
          (draft) => {
            if (!draft.find(item => item.id === questionId)) { draft.push(questionItem) }
            draft.push({ ...responseItem })
          },
        )
        setChatList(newList)
      },
      onFile: (file: VisionFile) => {
        responseItem.message_files = [...(responseItem.message_files || []), { ...file, belongs_to: 'assistant' }]
        const newList = produce(
          getChatList().filter(item => item.id !== responseItem.id && item.id !== placeholderAnswerId),
          (draft) => {
            if (!draft.find(item => item.id === questionId)) { draft.push(questionItem) }
            draft.push({ ...responseItem })
          },
        )
        setChatList(newList)
      },
      onMessageReplace: (messageReplace: any) => {
        if (messageReplace?.answer) {
          responseItem.content = messageReplace.answer
          const newList = produce(
            getChatList().filter(item => item.id !== responseItem.id && item.id !== placeholderAnswerId),
            (draft) => {
              if (!draft.find(item => item.id === questionId)) { draft.push(questionItem) }
              draft.push({ ...responseItem })
            },
          )
          setChatList(newList)
        }
      },
      onCompleted: async (hasError?: boolean) => {
        setIsResponding(false)
        abortControllerRef.current = null

        if (!hasError && tempNewConversationId) {
          if (typeof window !== 'undefined') {
            try {
              const pending = localStorage.getItem('denova_pending_files')
              if (pending) {
                localStorage.setItem(`denova_files_${tempNewConversationId}`, JSON.stringify([JSON.parse(pending)]))
                localStorage.removeItem('denova_pending_files')
              }
            }
            catch {
              // ignore
            }
          }

          try {
            const { data: allConversations }: any = await fetchConversations()
            if (Array.isArray(allConversations) && allConversations.length > 0) {
              const nameRes: any = await generationConversationName(tempNewConversationId).catch(() => null)
              const updated = produce(allConversations, (draft: any) => {
                const idx = draft.findIndex((c: any) => c.id === tempNewConversationId)
                if (idx > -1 && nameRes?.name) { draft[idx].name = nameRes.name }
              })
              setConversationList(updated as unknown as ConversationItem[])
            }
          }
          catch (e) {
            console.warn('Could not auto-generate title:', e)
          }

          setConversationIdChangeBecauseOfNew(true)
          setCurrConversationId(tempNewConversationId, APP_ID, false)
        }

        const rawFinal = responseItem.content || ''
        const finalText = removeDuplicateResponse(rawFinal)
        if (!hasError && finalText) {
          voiceCallbacks?.onComplete?.(finalText)
        }
      },
      onError: (err: any) => {
        setIsResponding(false)
        abortControllerRef.current = null
        setChatList(produce(getChatList(), (draft) => {
          const pIdx = draft.findIndex(item => item.id === placeholderAnswerId)
          if (pIdx > -1) { draft.splice(pIdx, 1) }
        }))
        Toast.notify({ type: 'error', message: 'Error al obtener respuesta del agente.' })
        voiceCallbacks?.onError?.(err)
      },
      onMessageEnd: () => {},
      onWorkflowStarted: () => {},
      onNodeStarted: () => {},
      onNodeFinished: () => {},
      onWorkflowFinished: () => {},
    })
  }

  const handleSelectTemplate = (template: any) => {
    setShowDocModal(false)
    handleSendMessage(template.prompt)
  }

  const currentTitle = useMemo(() => {
    if (isNewConversation) { return 'Nueva consulta estética' }
    const found = conversationList.find(c => c.id === currConversationId)
    return found?.name || currConversationInfo?.name || 'Consulta Clínica Denova'
  }, [conversationList, currConversationId, isNewConversation, currConversationInfo])

  // --- Pantalla de verificación de sesión ---
  if (authChecking) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#060B17] text-slate-200 gap-3">
        <div className="h-14 w-14 rounded-2xl bg-white p-1.5 shadow-xl flex items-center justify-center">
          <img src="/images/amyet-bot.png" alt="Amyet IA" className="h-full w-full object-contain" />
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin text-[#38BDF8]" />
          <span>Verificando sesión de WordPress...</span>
        </div>
      </div>
    )
  }

  // --- Pantalla de Login con WordPress ---
  if (!currentUser) {
    return <LoginView onLoginSuccess={handleLoginSuccess} />
  }

  return (
    <div className={`fixed inset-0 flex h-[100dvh] w-full select-text overflow-hidden font-sans transition-colors duration-300 ${
      darkMode ? 'dark bg-[#070C16] text-slate-100' : 'bg-[#F4F7FC] text-slate-900'
    }`}>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs md:hidden transition-opacity duration-300"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside className={`
        fixed md:relative inset-y-0 left-0 z-50 flex flex-col h-full border-r transition-all duration-300 ease-in-out select-none
        ${sidebarOpen
      ? 'w-[82vw] max-w-80 md:w-80 translate-x-0'
      : '-translate-x-full md:translate-x-0 md:w-0 md:border-r-0 md:overflow-hidden'
    }
        ${darkMode ? 'border-slate-800/80 bg-[#0B1325]/98' : 'border-[#E1E8F5] bg-white'}
        shadow-2xl md:shadow-none
      `}>

        <div className="flex h-16 sm:h-20 items-center justify-between px-4 sm:px-5 border-b border-inherit">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl bg-white dark:bg-[#0B1325] border border-blue-200 dark:border-slate-700 shadow-md shadow-[#0062D2]/25 overflow-hidden p-0.5">
              <img src="/images/amyet-bot.png" alt="Amyet IA" className="h-full w-full object-contain" />
            </div>
            <div className="flex flex-col truncate">
              <div className="flex items-center gap-1.5">
                <span className={`text-sm font-bold tracking-tight ${currentTheme.accentClass}`}>Amyet IA</span>
                <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-blue-100 dark:bg-blue-950 text-[#0052B4] dark:text-blue-300 font-semibold">PRO</span>
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">Denova Pharmaceutical</span>
            </div>
          </div>

          <button
            onClick={() => setSidebarOpen(false)}
            className="md:hidden p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-3 sm:p-3.5">
          <button
            onClick={() => {
              createNewChat()
              if (typeof window !== 'undefined' && window.innerWidth < 768) {
                setSidebarOpen(false)
              }
            }}
            className={`w-full flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-xs font-semibold tracking-wide transition-all shadow-sm cursor-pointer text-white ${currentTheme.bgClass} ${currentTheme.bgHoverClass} ${currentTheme.shadowClass}`}
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span>Nueva Consulta Clínica</span>
          </button>
        </div>

        <div className="px-3 sm:px-3.5 pb-2">
          <div className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs border ${
            darkMode
              ? 'bg-slate-900/70 border-slate-800 text-slate-400'
              : 'bg-[#F8FAFC] border-slate-200 text-slate-500'
          }`}>
            <Search className="h-3.5 w-3.5 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Buscar protocolos, chats..."
              className="w-full bg-transparent outline-none placeholder:text-inherit"
            />
          </div>
        </div>

        {/* Historial de conversaciones */}
        <div className="flex-1 overflow-y-auto px-2 space-y-1">
          {isNewConversation && (
            <div
              className={`group relative flex cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-xs transition-all ${
                darkMode
                  ? 'bg-[#13203E] text-white font-medium border border-blue-900/50'
                  : 'bg-[#EBF2FC] text-[#0052B4] font-semibold border border-blue-200/80 shadow-xs'
              }`}
            >
              <div className="flex items-center gap-2.5 truncate">
                <div className={`h-2 w-2 rounded-full shrink-0 ${currentTheme.bgClass}`}></div>
                <span className="truncate">Nueva consulta</span>
              </div>
            </div>
          )}

          {conversationList
            .filter(c => (c.name || 'Consulta').toLowerCase().includes(searchQuery.toLowerCase()))
            .map((chat) => {
              const isActive = !isNewConversation && chat.id === currConversationId
              const isEditing = editingConvId === chat.id

              return (
                <div
                  key={chat.id}
                  onClick={() => {
                    if (isEditing) { return }
                    setConversationIdChangeBecauseOfNew(false)
                    setCurrConversationId(chat.id, APP_ID, false)
                    if (typeof window !== 'undefined' && window.innerWidth < 768) {
                      setSidebarOpen(false)
                    }
                  }}
                  className={`group relative flex cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-xs transition-all gap-2 ${
                    isActive
                      ? darkMode
                        ? 'bg-[#13203E] text-white font-medium border border-blue-900/50'
                        : 'bg-[#EBF2FC] text-[#0052B4] font-semibold border border-blue-200/80 shadow-xs'
                      : darkMode
                        ? 'text-slate-400 hover:bg-slate-900/60 hover:text-slate-200'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {isEditing
                    ? (
                      <div className="flex items-center gap-1 flex-1 min-w-0" onClick={e => e.stopPropagation()}>
                        <input
                          type="text"
                          autoFocus
                          value={editingConvName}
                          onChange={e => setEditingConvName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') { saveEditingConversation(e) }
                            else if (e.key === 'Escape') { setEditingConvId(null) }
                          }}
                          className={`w-full text-xs px-2 py-1 rounded-md border outline-none ${
                            darkMode ? 'bg-slate-900 border-slate-600 text-white' : 'bg-white border-slate-300 text-slate-900'
                          }`}
                        />
                        <button onClick={saveEditingConversation} className="p-1 text-emerald-500 hover:opacity-80" title="Guardar">
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button onClick={() => setEditingConvId(null)} className="p-1 text-slate-400 hover:text-rose-500" title="Cancelar">
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )
                    : (
                      <>
                        <div className="flex items-center gap-2.5 truncate flex-1 min-w-0">
                          <div className={`h-2 w-2 rounded-full shrink-0 ${isActive ? currentTheme.bgClass : 'bg-slate-400'}`}></div>
                          <span
                            className="truncate"
                            onDoubleClick={e => startEditingConversation(e, chat)}
                            title="Doble clic para renombrar"
                          >
                            {chat.name || 'Consulta clínica'}
                          </span>
                        </div>

                        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                          <button
                            onClick={e => startEditingConversation(e, chat)}
                            className="p-1 hover:text-[#38BDF8] transition-colors"
                            title="Renombrar chat"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={e => handleDeleteConversation(e, chat.id)}
                            className="p-1 hover:text-rose-500 transition-colors"
                            title="Eliminar chat"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                </div>
              )
            })}
        </div>

        {/* Footer del Sidebar: Usuario WordPress + Personalización + Cerrar Sesión */}
        <div className={`p-3 sm:p-3.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-inherit flex items-center justify-between gap-2 shrink-0 ${
          darkMode ? 'bg-[#080E1C]' : 'bg-[#F8FAFC]'
        }`}>
          <button
            type="button"
            onClick={() => setShowSettings(true)}
            className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer group"
            title={`Conectado como @${currentUser.username} (${currentUser.email})`}
          >
            <div className="relative shrink-0">
              <div className="h-9 w-9 rounded-xl bg-white dark:bg-slate-900 flex items-center justify-center border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm">
                <img
                  src={userProfile.avatar || currentUser.avatar || '/images/user-avatar.png'}
                  alt={userProfile.name}
                  className="h-full w-full object-cover"
                />
              </div>
              <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900"></span>
            </div>
            <div className="flex flex-col truncate">
              <span className="text-xs font-semibold truncate group-hover:underline">{userProfile.name}</span>
              <span className="text-[10px] text-slate-500 truncate">{userProfile.role}</span>
            </div>
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => setShowSettings(true)}
              className={`p-2 rounded-xl transition-all cursor-pointer ${
                darkMode ? 'hover:bg-slate-800 text-slate-400 hover:text-white' : 'hover:bg-slate-200 text-slate-600 hover:text-slate-900'
              }`}
              title="Personalización y Perfil"
            >
              <Palette className="h-4 w-4" />
            </button>

            <button
              onClick={handleLogout}
              className={`p-2 rounded-xl transition-all cursor-pointer ${
                darkMode ? 'hover:bg-rose-500/20 text-slate-400 hover:text-rose-400' : 'hover:bg-rose-50 text-slate-600 hover:text-rose-600'
              }`}
              title="Cerrar sesión"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* CANVAS CENTRAL */}
      <main
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        className="flex flex-1 flex-col h-full min-w-0 relative overflow-hidden"
      >
        {isDragging && (
          <div className="absolute inset-0 z-50 flex items-center justify-center p-6 bg-[#0062D2]/10 backdrop-blur-md border-2 border-dashed border-[#0062D2] dark:border-[#38BDF8] rounded-3xl m-3 pointer-events-none transition-all">
            <div className="flex flex-col items-center justify-center p-8 text-center rounded-3xl bg-white/95 dark:bg-[#0B1325]/95 shadow-2xl border border-blue-200 dark:border-slate-700 max-w-md pointer-events-none">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-950/80 text-[#0062D2] dark:text-[#38BDF8] mb-4 animate-bounce">
                <UploadCloud className="h-8 w-8" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Suelta tus imágenes o documentos aquí
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                Amyet IA analizará protocolos, PDFs, Word, Excel, capturas o imágenes clínicas automáticamente.
              </p>
            </div>
          </div>
        )}

        {/* Header */}
        <header className={`flex h-14 sm:h-16 shrink-0 items-center justify-between px-3 sm:px-6 border-b z-20 backdrop-blur-md transition-colors select-none ${
          darkMode ? 'border-slate-800/80 bg-[#070C16]/90' : 'border-[#E1E8F5] bg-white/95'
        }`}>
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className={`p-2 rounded-xl border transition-colors shrink-0 cursor-pointer ${
                darkMode ? 'border-slate-700 bg-slate-900/80 hover:bg-slate-800 text-slate-200' : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
              }`}
              title="Historial de chats y perfil"
              aria-label="Abrir historial de chats y perfil"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2 min-w-0">
              <h2 className="text-xs sm:text-sm font-bold truncate">
                {currentTitle}
              </h2>
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 shrink-0">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span className="hidden sm:inline">Amyet · @{currentUser.username}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              onClick={() => setShowVoiceOrb(true)}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-full text-xs font-semibold bg-gradient-to-r ${currentTheme.gradientClass} text-white hover:opacity-95 transition-all shadow-md cursor-pointer ${currentTheme.shadowClass}`}
              title="Modo Manos Libres (Voz bidireccional)"
            >
              <Headphones className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden md:inline">Modo Manos Libres</span>
            </button>

            <button
              onClick={handleToggleDarkMode}
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                darkMode ? 'border-slate-800 hover:bg-slate-800 text-amber-400' : 'border-slate-200 hover:bg-slate-100 text-slate-700'
              }`}
              title={darkMode ? 'Modo Claro Clínico' : 'Modo Oscuro'}
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* FEED DE MENSAJES */}
        <div className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-6 md:px-12 py-4 sm:py-6 space-y-4 sm:space-y-6 select-text">
          {chatList.map((msg, index) => {
            const isUser = !msg.isAnswer
            const isLastMessage = index === chatList.length - 1
            const isSpeaking = isSpeakingMessageId === msg.id
            const cleanAnswerContent = !isUser ? removeDuplicateResponse(msg.content || '') : msg.content
            const activeTool = !isUser && isResponding && isLastMessage
              ? (msg.agent_thoughts || []).slice().reverse().find(t => Boolean(t.tool))?.tool
              : undefined
            const fontSizeClass = visualSettings.fontSize === 'sm' ? 'text-xs' : visualSettings.fontSize === 'lg' ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'

            const msgImages = (msg.message_files || [])
              .filter(f => f.type === 'image' && f.url)
              .map(f => f.url)
            const msgDocs = (msg.message_files || [])
              .filter(f => f.type !== 'image' || !f.url)

            return (
              <div key={msg.id || index} className={`flex gap-2.5 sm:gap-3.5 max-w-4xl mx-auto ${isUser ? 'justify-end' : 'justify-start'}`}>

                {!isUser && (
                  <div className={`flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-white dark:bg-[#0F182B] border border-blue-200 dark:border-slate-700 shadow-md ${currentTheme.shadowClass} overflow-hidden p-0.5`}>
                    <img src="/images/amyet-bot.png" alt="Amyet Bot" className="h-full w-full object-contain" />
                  </div>
                )}

                <div className="flex flex-col space-y-2 max-w-[88%] sm:max-w-[80%]">

                  {/* Indicador limpio y breve solo mientras el agente está trabajando (sin exponer razonamiento interno) */}
                  {!isUser && isResponding && isLastMessage && !cleanAnswerContent && (
                    <div className={`text-[11px] font-medium px-3 py-1.5 rounded-xl border inline-flex items-center gap-2 self-start select-none ${
                      darkMode ? 'bg-slate-900/90 border-slate-800 text-slate-300' : 'bg-blue-50/70 border-blue-100 text-[#0052B4]'
                    }`}>
                      <Loader2 className={`h-3.5 w-3.5 ${currentTheme.accentClass} animate-spin shrink-0`} />
                      <span>{activeTool ? 'Consultando datos conectados...' : 'Amyet está analizando tu consulta...'}</span>
                    </div>
                  )}

                  <div className={`relative px-3.5 py-3 sm:px-4 sm:py-3.5 rounded-2xl ${fontSizeClass} leading-relaxed select-text ${
                    isUser
                      ? visualSettings.bubbleStyle === 'glass'
                        ? darkMode
                          ? 'bg-blue-600/30 border border-blue-400/30 text-white backdrop-blur-md rounded-tr-xs shadow-md'
                          : 'bg-blue-600/20 border border-blue-500/30 text-slate-900 backdrop-blur-md rounded-tr-xs shadow-md'
                        : visualSettings.bubbleStyle === 'minimal'
                          ? `${currentTheme.bgClass} !text-white rounded-tr-xs shadow-none`
                          : `bg-gradient-to-r ${currentTheme.gradientClass} !text-white rounded-tr-xs shadow-md ${currentTheme.shadowClass}`
                      : darkMode
                        ? 'bg-[#0F182B] border border-slate-800 text-slate-100 rounded-tl-xs shadow-sm'
                        : 'bg-white border border-[#E1E8F5] text-slate-800 rounded-tl-xs shadow-sm'
                  }`}>

                    {msgImages.length > 0 && (
                      <div className="mb-2.5">
                        <ImageGallery srcs={msgImages} />
                      </div>
                    )}

                    {msgDocs.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-2.5 select-none">
                        {msgDocs.map((file, fIdx) => {
                          const displayName = file.name || (file.type === 'image' ? 'Imagen adjunta' : 'Documento adjunto')
                          const downloadable = file.url && (file.url.startsWith('http') || file.url.startsWith('blob:'))
                          return (
                            <div
                              key={fIdx}
                              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs border ${
                                isUser
                                  ? 'bg-black/20 border-white/15 text-white'
                                  : darkMode
                                    ? 'bg-slate-800 border-slate-700 text-slate-200'
                                    : 'bg-slate-100 border-slate-200 text-slate-700'
                              }`}
                            >
                              <FileText className="h-3.5 w-3.5 shrink-0" />
                              <div className="flex flex-col min-w-0">
                                <span className="truncate max-w-[180px] font-medium text-[11px]">{displayName}</span>
                                {file.size ? <span className="text-[9px] opacity-70">{formatFileSize(file.size)}</span> : null}
                              </div>
                              {downloadable && (
                                <a
                                  href={file.url}
                                  download={displayName}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-1 rounded hover:bg-white/20 transition-colors"
                                  title="Abrir o descargar"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                </a>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )}

                    {isUser
                      ? (
                        <div className="whitespace-pre-wrap font-normal select-text">
                          {msg.content}
                        </div>
                      )
                      : cleanAnswerContent
                        ? (
                          <div className="select-text">
                            <Markdown content={cleanAnswerContent} />
                          </div>
                        )
                        : (
                          <div className="flex items-center gap-2 py-1">
                            <RefreshCw className={`h-3.5 w-3.5 animate-spin ${currentTheme.accentClass}`} />
                            <span className="text-xs text-slate-400">Generando respuesta...</span>
                          </div>
                        )}

                    {msg.suggestedQuestions && msg.suggestedQuestions.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-inherit space-y-1.5 select-none">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Preguntas Frecuentes:</span>
                        <div className="flex flex-wrap gap-1.5">
                          {msg.suggestedQuestions.map((q, qIdx) => (
                            <button
                              key={qIdx}
                              onClick={() => handleSendMessage(q)}
                              className={`text-left text-xs px-2.5 py-1 rounded-lg ${currentTheme.lightBg} hover:opacity-80 transition-colors cursor-pointer`}
                            >
                              {q}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className={`flex items-center gap-2 text-[10px] px-1 select-none ${
                    darkMode ? 'text-slate-500' : 'text-slate-400'
                  } ${isUser ? 'justify-end' : 'justify-start'}`}>
                    <span>{formatMessageTime(msg.created_at)}</span>
                    {!isUser && cleanAnswerContent && (
                      <>
                        <span>•</span>
                        <button
                          onClick={() => speakText(cleanAnswerContent, msg.id)}
                          className={`flex items-center gap-1 transition-colors cursor-pointer ${
                            isSpeaking ? `${currentTheme.accentClass} font-bold` : 'hover:text-blue-500'
                          }`}
                        >
                          {isSpeaking ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
                          <span>{isSpeaking ? 'Silenciar' : 'Escuchar'}</span>
                        </button>
                        <span>•</span>
                        <button
                          onClick={() => handleCopy(cleanAnswerContent, msg.id)}
                          className="hover:text-emerald-500 flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          {copiedId === msg.id ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                          <span>{copiedId === msg.id ? 'Copiado' : 'Copiar'}</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {isUser && (
                  <div className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-md overflow-hidden p-0.5">
                    <img
                      src={userProfile.avatar || currentUser.avatar || '/images/user-avatar.png'}
                      alt={userProfile.name}
                      className="h-full w-full object-cover rounded-lg sm:rounded-xl"
                    />
                  </div>
                )}
              </div>
            )
          })}

          <div ref={messagesEndRef} />
        </div>

        {/* INPUT DOCK */}
        <div className="p-2 sm:p-4 md:px-12 md:pb-6 pb-[max(0.5rem,env(safe-area-inset-bottom))] z-10 shrink-0">
          <div className={`relative max-w-4xl mx-auto rounded-2xl border shadow-xl backdrop-blur-xl transition-all ${
            darkMode
              ? 'bg-[#0C1425]/90 border-slate-800 focus-within:border-[#0062D2] shadow-black/40'
              : 'bg-white/95 border-[#D8E3F5] focus-within:border-[#0062D2] shadow-blue-900/5'
          }`}>

            {attachedFiles.length > 0 && (
              <div className="flex flex-wrap gap-2 px-3 sm:px-4 pt-2.5 sm:pt-3">
                {attachedFiles.map((file) => (
                  <div
                    key={file.localId}
                    className={`flex items-center gap-2 pl-2 pr-1.5 py-1.5 rounded-xl text-xs border ${
                      file.error
                        ? 'bg-rose-500/10 border-rose-500/40 text-rose-400'
                        : darkMode
                          ? 'bg-slate-800 border-slate-700 text-slate-200'
                          : 'bg-blue-50 border-blue-200 text-[#0052B4]'
                    }`}
                  >
                    {file.type === 'image' && file.previewUrl
                      ? (
                        <img src={file.previewUrl} alt={file.name} className="h-7 w-7 rounded-md object-cover shrink-0" />
                      )
                      : file.type === 'url'
                        ? <Globe className="h-4 w-4 text-cyan-500 shrink-0" />
                        : <FileText className="h-4 w-4 text-[#0062D2] shrink-0" />}

                    <div className="flex flex-col min-w-0">
                      <span className="max-w-[130px] sm:max-w-[170px] truncate font-medium">{file.name}</span>
                      {file.size ? <span className="text-[9px] opacity-70">{formatFileSize(file.size)}</span> : null}
                    </div>

                    {file.uploading && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0062D2] shrink-0" />}

                    <button
                      type="button"
                      onClick={() => removeAttachedFile(file.localId)}
                      className="p-0.5 hover:text-rose-500 cursor-pointer"
                      title="Quitar archivo"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={(e) => { e.preventDefault(); handleSendMessage() }} className="p-2.5 sm:p-3">
              <textarea
                ref={textareaRef}
                value={inputText}
                onChange={e => setInputText(e.target.value)}
                onPaste={handlePaste}
                onKeyDown={(e) => {
                  if (visualSettings.sendOnEnter) {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      handleSendMessage()
                    }
                  }
                  else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                    e.preventDefault()
                    handleSendMessage()
                  }
                }}
                rows={2}
                placeholder={isRecordingAudio ? 'Dictando a Amyet IA... (habla con normalidad)' : 'Escribe una consulta, pega una imagen (Ctrl+V) o adjunta documentos...'}
                className="w-full resize-none bg-transparent px-1 py-1 text-xs sm:text-sm outline-none placeholder:text-slate-400 font-normal leading-relaxed min-h-[44px]"
              />

              <div className="flex items-center justify-between pt-2 border-t border-inherit">
                <div className="flex items-center gap-1.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setSidebarOpen(true)}
                    className={`md:hidden p-2 rounded-xl border transition-colors cursor-pointer shrink-0 ${
                      darkMode ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-blue-50/70 border-blue-200 text-[#0062D2]'
                    }`}
                    title="Ver historial de chats"
                    aria-label="Ver historial de chats"
                  >
                    <Menu className="h-4 w-4" />
                  </button>

                  <label className={`cursor-pointer p-2 rounded-xl transition-colors ${
                    darkMode ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-blue-50 text-slate-600'
                  }`} title="Adjuntar imagen o documento">
                    <Paperclip className="h-4 w-4" />
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.md,.ppt,.pptx,.json,.xml,.html"
                      className="hidden"
                      onChange={(e) => {
                        const files = Array.from(e.target.files || [])
                        files.forEach(handleFileUpload)
                        if (fileInputRef.current) { fileInputRef.current.value = '' }
                      }}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={toggleSpeechRecognition}
                    className={`p-2 rounded-xl transition-all cursor-pointer ${
                      isRecordingAudio
                        ? 'bg-rose-500 text-white animate-pulse shadow-md shadow-rose-500/30'
                        : darkMode
                          ? 'hover:bg-slate-800 text-slate-400'
                          : 'hover:bg-blue-50 text-slate-600'
                    }`}
                    title={isRecordingAudio ? 'Detener dictado' : 'Dictar por voz (STT)'}
                  >
                    {isRecordingAudio ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  </button>

                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowSkillDropdown(!showSkillDropdown)}
                      className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl font-medium transition-all border max-w-[170px] sm:max-w-xs cursor-pointer ${
                        darkMode
                          ? 'bg-slate-900/80 hover:bg-slate-800 text-slate-300 border-slate-700'
                          : 'bg-slate-50 hover:bg-blue-50 text-slate-800 border-slate-200'
                      }`}
                    >
                      <selectedSkill.icon className={`h-3.5 w-3.5 ${currentTheme.accentClass} shrink-0`} />
                      <span className="font-semibold truncate text-[11px] sm:text-xs">{selectedSkill.name}</span>
                      <ChevronDown className="h-3 w-3 opacity-60 shrink-0" />
                    </button>

                    {showSkillDropdown && (
                      <div className={`absolute bottom-full mb-2 left-0 w-[calc(100vw-2.5rem)] sm:w-80 max-w-xs sm:max-w-sm rounded-2xl border p-2 shadow-2xl z-50 ${
                        darkMode ? 'bg-[#0A101D] border-slate-800 text-slate-200' : 'bg-white border-slate-200 text-slate-800'
                      }`}>
                        <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Especialidad / Rol en Cabina
                        </div>
                        {skills.map(s => (
                          <button
                            type="button"
                            key={s.id}
                            onClick={() => {
                              setSelectedSkill(s)
                              setShowSkillDropdown(false)
                            }}
                            className={`w-full flex items-start gap-2.5 p-2 rounded-xl text-left transition-colors cursor-pointer ${
                              selectedSkill.id === s.id
                                ? darkMode ? 'bg-blue-950/80 text-white' : `${currentTheme.lightBg} font-semibold`
                                : darkMode ? 'hover:bg-slate-900' : 'hover:bg-slate-50'
                            }`}
                          >
                            <s.icon className={`h-4 w-4 mt-0.5 ${currentTheme.accentClass} shrink-0`} />
                            <div className="flex flex-col">
                              <span className="text-xs font-semibold">{s.name}</span>
                              <span className="text-[10px] text-slate-500">{s.desc}</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {isResponding
                  ? (
                    <button
                      type="button"
                      onClick={handleStopResponding}
                      className="flex items-center justify-center h-9 w-9 rounded-xl transition-all shadow-md bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/25 cursor-pointer shrink-0"
                      title="Detener consulta"
                    >
                      <Square className="h-4 w-4 fill-white" />
                    </button>
                  )
                  : (
                    <button
                      type="submit"
                      disabled={(!inputText.trim() && attachedFiles.filter(f => !f.error).length === 0) || attachedFiles.some(f => f.uploading)}
                      className={`flex items-center justify-center h-9 w-9 rounded-xl transition-all shadow-md shrink-0 ${
                        (inputText.trim() || attachedFiles.filter(f => !f.error).length > 0) && !attachedFiles.some(f => f.uploading)
                          ? `${currentTheme.bgClass} ${currentTheme.bgHoverClass} text-white ${currentTheme.shadowClass} cursor-pointer`
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                      }`}
                      title="Enviar consulta"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  )}
              </div>
            </form>
          </div>
        </div>
      </main>

      {/* MODAL DOCUMENTOS */}
      {showDocModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4">
          <div className={`relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl sm:rounded-3xl p-4 sm:p-6 border shadow-2xl ${
            darkMode ? 'bg-[#0B1325] border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            <div className="flex items-center justify-between pb-3 border-b border-inherit">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-[#0062D2]" />
                <h3 className="text-sm font-bold">Generador de Documentos Estéticos</h3>
              </div>
              <button onClick={() => setShowDocModal(false)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              {documentTemplates.map(tpl => (
                <div
                  key={tpl.id}
                  onClick={() => handleSelectTemplate(tpl)}
                  className={`p-3.5 rounded-2xl border cursor-pointer transition-all hover:scale-[1.01] ${
                    darkMode
                      ? 'bg-slate-900/60 border-slate-800 hover:border-[#0062D2] hover:bg-slate-900'
                      : 'bg-[#F8FAFC] border-slate-200 hover:border-[#0062D2] hover:bg-blue-50/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#0062D2] dark:text-[#38BDF8]">{tpl.title}</span>
                    <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-950 text-[#0052B4] dark:text-blue-300 font-semibold">
                      {tpl.tag}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{tpl.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL VOZ BIDIRECCIONAL */}
      <VoiceModal
        isOpen={showVoiceOrb}
        onClose={() => setShowVoiceOrb(false)}
        speechRate={config.speechRate}
        darkMode={darkMode}
        onSendVoiceMessage={(msg, callbacks) => handleSendMessage(msg, callbacks)}
      />

      {/* MODAL URL */}
      {showUrlModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4">
          <div className={`w-full max-w-md rounded-2xl p-4 sm:p-6 border shadow-2xl ${
            darkMode ? 'bg-[#0B1325] border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            <h3 className="text-xs font-bold flex items-center gap-2 text-[#0062D2]">
              <Globe className="h-4 w-4" /> Analizar Ficha Técnica o Artículo Web
            </h3>
            <input
              type="url"
              value={urlInput}
              onChange={e => setUrlInput(e.target.value)}
              placeholder="https://denovapharmaceutical.es/producto-o-tratamiento"
              className={`w-full mt-3 px-3 py-2 rounded-xl text-xs outline-none border ${
                darkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
              }`}
            />
            <div className="flex justify-end gap-2 mt-4">
              <button onClick={() => setShowUrlModal(false)} className="px-3 py-1.5 text-xs text-slate-400">
                Cancelar
              </button>
              <button
                onClick={() => {
                  if (urlInput.trim()) {
                    setAttachedFiles(prev => [...prev, {
                      localId: `url-${Date.now()}`,
                      name: urlInput.trim(),
                      url: urlInput.trim(),
                      type: 'url',
                    }])
                    setUrlInput('')
                    setShowUrlModal(false)
                  }
                }}
                className="px-4 py-1.5 rounded-xl text-xs font-bold bg-[#0062D2] text-white hover:bg-[#0052B4]"
              >
                Adjuntar Enlace
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PERSONALIZACIÓN, PERFIL Y VOZ (SINCRONIZADO CON WORDPRESS) */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-3 sm:p-4">
          <div className={`relative w-full max-w-xl max-h-[92vh] flex flex-col rounded-2xl sm:rounded-3xl border shadow-2xl overflow-hidden ${
            darkMode ? 'bg-[#0A101E] border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            <div className="flex items-center justify-between p-4 sm:px-6 sm:py-4 border-b border-inherit shrink-0">
              <div className="flex items-center gap-2.5">
                <div className={`p-2 rounded-xl ${currentTheme.lightBg}`}>
                  <Palette className={`h-5 w-5 ${currentTheme.accentClass}`} />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold">Personalización & Perfil</h3>
                  <p className="text-[11px] text-slate-400">Tus colores, voz y foto se sincronizan con tu cuenta de WordPress</p>
                </div>
              </div>
              <button
                onClick={() => setShowSettings(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-1.5 px-4 sm:px-6 pt-3 pb-1 border-b border-inherit shrink-0 overflow-x-auto">
              <button
                type="button"
                onClick={() => setActiveSettingsTab('visual')}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all shrink-0 cursor-pointer ${
                  activeSettingsTab === 'visual'
                    ? `${currentTheme.lightBg} ${currentTheme.borderClass} border`
                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Aspecto Visual</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveSettingsTab('profile')}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all shrink-0 cursor-pointer ${
                  activeSettingsTab === 'profile'
                    ? `${currentTheme.lightBg} ${currentTheme.borderClass} border`
                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                }`}
              >
                <User className="h-3.5 w-3.5" />
                <span>Mi Perfil & Foto</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveSettingsTab('system')}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all shrink-0 cursor-pointer ${
                  activeSettingsTab === 'system'
                    ? `${currentTheme.lightBg} ${currentTheme.borderClass} border`
                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Sistema & Voz</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 text-xs">
              {activeSettingsTab === 'visual' && (
                <div className="space-y-5">
                  <div className="space-y-2.5">
                    <label className="font-bold text-slate-400 uppercase tracking-wider text-[10px]">
                      Color de Acento y Marca
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {Object.values(COLOR_THEMES).map((th) => {
                        const isSelected = visualSettings.accentColor === th.id
                        return (
                          <button
                            key={th.id}
                            type="button"
                            onClick={() => setVisualSettings(prev => ({ ...prev, accentColor: th.id }))}
                            className={`flex items-center gap-2.5 p-2.5 rounded-xl border transition-all text-left cursor-pointer ${
                              isSelected
                                ? `${th.borderClass} ${th.lightBg} ring-2 ${th.ringClass} font-semibold`
                                : darkMode
                                  ? 'border-slate-800 bg-slate-900/50 hover:bg-slate-800/80 text-slate-300'
                                  : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
                            }`}
                          >
                            <span
                              className="h-5 w-5 rounded-full shrink-0 shadow-sm flex items-center justify-center"
                              style={{ backgroundColor: th.color }}
                            >
                              {isSelected && <CheckCircle2 className="h-3.5 w-3.5 text-white" />}
                            </span>
                            <span className="text-xs truncate">{th.name}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <label className="font-bold text-slate-400 uppercase tracking-wider text-[10px]">
                      Modo de Visualización
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setDarkMode(false)}
                        className={`flex items-center gap-3 p-3 rounded-xl border transition-all cursor-pointer ${
                          !darkMode
                            ? 'border-[#0062D2] bg-blue-50/70 text-[#0062D2] ring-2 ring-[#0062D2]/30 font-semibold'
                            : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Sun className="h-5 w-5 text-amber-500 shrink-0" />
                        <div className="text-left">
                          <div className="text-xs font-semibold">Claro Clínico</div>
                          <div className="text-[10px] text-slate-400">Luminoso para consulta</div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDarkMode(true)}
                        className={`flex items-center gap-3 p-3 rounded-xl border transition-all cursor-pointer ${
                          darkMode
                            ? 'border-[#0062D2] bg-blue-950/40 text-white ring-2 ring-[#0062D2]/30 font-semibold'
                            : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Moon className="h-5 w-5 text-blue-400 shrink-0" />
                        <div className="text-left">
                          <div className="text-xs font-semibold">Oscuro Noche</div>
                          <div className="text-[10px] text-slate-400">Alto contraste estético</div>
                        </div>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <label className="font-bold text-slate-400 uppercase tracking-wider text-[10px]">
                      Tamaño de Letra en el Chat
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'sm' as FontSizeId, label: 'Compacta', desc: '12px' },
                        { id: 'base' as FontSizeId, label: 'Estándar', desc: '14px' },
                        { id: 'lg' as FontSizeId, label: 'Grande', desc: '16px' },
                      ].map(opt => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setVisualSettings(prev => ({ ...prev, fontSize: opt.id }))}
                          className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                            visualSettings.fontSize === opt.id
                              ? `${currentTheme.lightBg} ${currentTheme.borderClass} ring-1 ${currentTheme.ringClass} font-semibold`
                              : darkMode
                                ? 'border-slate-800 bg-slate-900/50 text-slate-400 hover:text-white'
                                : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          <div className="text-xs font-semibold">{opt.label}</div>
                          <div className="text-[10px] text-slate-400">{opt.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <label className="font-bold text-slate-400 uppercase tracking-wider text-[10px]">
                      Estilo de Burbuja de Mensajes
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'modern' as BubbleStyleId, label: 'Degradado', desc: 'Moderno' },
                        { id: 'glass' as BubbleStyleId, label: 'Cristal', desc: 'Glassmorphism' },
                        { id: 'minimal' as BubbleStyleId, label: 'Plano', desc: 'Minimalista' },
                      ].map(st => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setVisualSettings(prev => ({ ...prev, bubbleStyle: st.id }))}
                          className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                            visualSettings.bubbleStyle === st.id
                              ? `${currentTheme.lightBg} ${currentTheme.borderClass} ring-1 ${currentTheme.ringClass} font-semibold`
                              : darkMode
                                ? 'border-slate-800 bg-slate-900/50 text-slate-400 hover:text-white'
                                : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          <div className="text-xs font-semibold">{st.label}</div>
                          <div className="text-[10px] text-slate-400">{st.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div
                    onClick={() => setVisualSettings(prev => ({ ...prev, sendOnEnter: !prev.sendOnEnter }))}
                    className={`p-3.5 rounded-2xl border flex items-center justify-between cursor-pointer transition-all ${
                      darkMode ? 'bg-slate-900/60 border-slate-800' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="pr-3">
                      <div className="text-xs font-bold">Enviar mensaje con tecla Enter</div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {visualSettings.sendOnEnter
                          ? 'Enter envía el mensaje y Shift+Enter añade salto de línea.'
                          : 'Enter añade salto de línea y Ctrl/Cmd+Enter envía.'}
                      </p>
                    </div>
                    <div className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors shrink-0 ${
                      visualSettings.sendOnEnter ? `${currentTheme.bgClass} justify-end` : 'bg-slate-600 justify-start'
                    }`}>
                      <div className="bg-white w-4 h-4 rounded-full shadow-md" />
                    </div>
                  </div>
                </div>
              )}

              {activeSettingsTab === 'profile' && (
                <div className="space-y-5">
                  <div className={`p-3 rounded-2xl border flex items-center gap-2.5 ${
                    darkMode ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  }`}>
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    <div className="text-[11px]">
                      Cuenta WordPress verificada: <strong>@{currentUser.username}</strong> ({currentUser.email}) · Rol: <strong>{getRoleDisplayName(currentUser.role)}</strong>
                    </div>
                  </div>

                  <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row items-center gap-4 ${
                    darkMode ? 'bg-slate-900/60 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}>
                    <div className="relative shrink-0">
                      <div className="h-20 w-20 rounded-2xl overflow-hidden border-2 border-slate-300 dark:border-slate-700 shadow-md bg-white dark:bg-slate-950">
                        <img
                          src={userProfile.avatar || currentUser.avatar || '/images/user-avatar.png'}
                          alt="Avatar actual"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <label
                        className={`absolute -bottom-1.5 -right-1.5 p-1.5 rounded-xl cursor-pointer shadow-lg text-white ${currentTheme.bgClass} ${currentTheme.bgHoverClass}`}
                        title="Subir nueva foto"
                      >
                        <Camera className="h-3.5 w-3.5" />
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleAvatarUpload}
                        />
                      </label>
                    </div>

                    <div className="flex flex-col items-center sm:items-start text-center sm:text-left space-y-1.5">
                      <span className="font-bold text-xs">Foto de Perfil (sincronizada entre dispositivos)</span>
                      <p className="text-[11px] text-slate-400">
                        Se optimiza automáticamente para que aparezca igual en tu teléfono y computador.
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <label className={`cursor-pointer px-3 py-1.5 rounded-xl text-xs font-bold text-white shadow-sm ${currentTheme.bgClass} ${currentTheme.bgHoverClass}`}>
                          <span>Cargar foto</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleAvatarUpload}
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => setUserProfile(prev => ({ ...prev, avatar: currentUser.avatar || '/images/user-avatar.png' }))}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-inherit text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>Avatar de WordPress</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="font-bold text-slate-400 uppercase tracking-wider text-[10px]">
                      O elige un Avatar Predeterminado
                    </label>
                    <div className="grid grid-cols-5 gap-2">
                      {PRESET_AVATARS.map((av) => {
                        const isSelected = userProfile.avatar === av.src
                        return (
                          <button
                            key={av.id}
                            type="button"
                            onClick={() => setUserProfile(prev => ({ ...prev, avatar: av.src }))}
                            className={`flex flex-col items-center gap-1 p-2 rounded-xl border transition-all cursor-pointer ${
                              isSelected
                                ? `${currentTheme.borderClass} ${currentTheme.lightBg} ring-2 ${currentTheme.ringClass}`
                                : darkMode
                                  ? 'border-slate-800 hover:bg-slate-900 text-slate-400'
                                  : 'border-slate-200 hover:bg-slate-100 text-slate-600'
                            }`}
                          >
                            <div className="h-10 w-10 rounded-xl overflow-hidden bg-white dark:bg-slate-900 border border-inherit">
                              <img src={av.src} alt={av.name} className="h-full w-full object-cover" />
                            </div>
                            <span className="text-[10px] truncate max-w-full font-medium">{av.name}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div className="space-y-3 pt-2 border-t border-inherit">
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-400">Nombre visible</label>
                      <input
                        type="text"
                        value={userProfile.name}
                        onChange={e => setUserProfile(prev => ({ ...prev, name: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border outline-none bg-transparent"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-semibold text-slate-400">Cargo o especialidad</label>
                      <input
                        type="text"
                        value={userProfile.role}
                        onChange={e => setUserProfile(prev => ({ ...prev, role: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border outline-none bg-transparent"
                      />
                    </div>
                  </div>
                </div>
              )}

              {activeSettingsTab === 'system' && (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-400">Nombre de la Clínica / Departamento</label>
                    <input
                      type="text"
                      value={config.clinicName}
                      onChange={e => setConfig(prev => ({ ...prev, clinicName: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border outline-none bg-transparent"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="font-semibold text-slate-400">Velocidad de Voz (TTS)</label>
                      <span className={`font-mono font-bold ${currentTheme.accentClass}`}>{config.speechRate.toFixed(1)}x</span>
                    </div>
                    <input
                      type="range"
                      min="0.8"
                      max="1.6"
                      step="0.1"
                      value={config.speechRate}
                      onChange={e => setConfig(prev => ({ ...prev, speechRate: parseFloat(e.target.value) }))}
                      className="w-full cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                      <span>0.8x Pausado</span>
                      <span>1.0x Normal</span>
                      <span>1.6x Rápido</span>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-inherit">
                    <span className="font-semibold text-slate-400 block">Herramientas MCP Activas en WordPress</span>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="flex items-center gap-2 p-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[11px]">
                        <Package className={`h-4 w-4 ${currentTheme.accentClass}`} />
                        <span>MCP WooCommerce</span>
                      </div>
                      <div className="flex items-center gap-2 p-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[11px]">
                        <Droplet className="h-4 w-4 text-[#00B4D8]" />
                        <span>MCP Vademécum</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between p-4 sm:px-6 border-t border-inherit shrink-0 bg-slate-50/50 dark:bg-slate-900/30">
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="px-4 py-2 rounded-xl text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                Cerrar
              </button>

              <button
                type="button"
                disabled={savingPreferences}
                onClick={handleSavePreferences}
                className={`px-5 py-2 rounded-xl text-white text-xs font-bold shadow-md transition-all cursor-pointer disabled:opacity-60 flex items-center gap-2 ${currentTheme.bgClass} ${currentTheme.bgHoverClass} ${currentTheme.shadowClass}`}
              >
                {savingPreferences && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Guardar y Aplicar</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
