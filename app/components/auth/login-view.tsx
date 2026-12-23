'use client'

import React, { useState } from 'react'
import {
  Lock,
  User,
  Eye,
  EyeOff,
  Sparkles,
  AlertCircle,
  Loader2,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react'
import type { AuthenticatedUser, UserPreferences } from '@/config/auth'

interface LoginViewProps {
  onLoginSuccess: (user: AuthenticatedUser, preferences?: Partial<UserPreferences>) => void
}

export default function LoginView({ onLoginSuccess }: LoginViewProps) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const handleLogin = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!username.trim() || !password) {
      setErrorMsg('Por favor ingresa tu usuario o correo y tu contraseña de WordPress.')
      return
    }

    setLoading(true)
    setErrorMsg('')

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          username: username.trim(),
          password,
        }),
      })

      const data = await res.json().catch(() => null)

      if (res.ok && data?.success && data?.user) {
        onLoginSuccess(data.user, data.preferences || {})
      }
      else {
        setErrorMsg(data?.message || 'Credenciales incorrectas. Verifica tu usuario y contraseña de Denova.')
      }
    }
    catch {
      setErrorMsg('No se pudo conectar con el servidor de autenticación. Intenta nuevamente.')
    }
    finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#060B17] p-4 sm:p-6 relative overflow-hidden font-sans text-slate-100">
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-[#0062D2]/20 rounded-full blur-3xl pointer-events-none animate-pulse" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-[#00B4D8]/15 rounded-full blur-3xl pointer-events-none animate-pulse" />

      <div className="w-full max-w-md bg-[#0B1325]/92 backdrop-blur-2xl border border-slate-800/80 rounded-3xl p-6 sm:p-8 shadow-2xl shadow-black/80 relative z-10">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="relative mb-3 group">
            <div className="absolute -inset-1 bg-gradient-to-r from-[#0062D2] to-[#00B4D8] rounded-2xl blur opacity-35 group-hover:opacity-65 transition duration-500" />
            <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-white border border-blue-200/60 p-1.5 shadow-xl overflow-hidden">
              <img
                src="/images/amyet-bot.png"
                alt="Amyet IA - Denova Pharmaceutical"
                className="w-full h-full object-contain"
              />
            </div>
          </div>

          <h1 className="text-xl sm:text-2xl font-bold tracking-tight bg-gradient-to-r from-white via-blue-100 to-cyan-200 bg-clip-text text-transparent">
            Amyet IA · Denova
          </h1>
          <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5 font-medium">
            <Sparkles className="h-3.5 w-3.5 text-[#38BDF8]" />
            Acceso con tu cuenta de denovapharmaceutical.es
          </p>
        </div>

        {errorMsg && (
          <div className="mb-5 p-3 sm:p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
            <div className="flex-1 leading-relaxed">{errorMsg}</div>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label htmlFor="denova-login-username" className="block text-xs font-semibold text-slate-300 mb-1.5">
              Usuario o Correo de WordPress
            </label>
            <div className="relative flex items-center">
              <User className="absolute left-3.5 h-4 w-4 text-slate-400 pointer-events-none" />
              <input
                id="denova-login-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="usuario o correo@denovapharmaceutical.es"
                required
                className="w-full bg-[#070C18] border border-slate-700/80 focus:border-[#0062D2] rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none transition-all focus:ring-1 focus:ring-[#38BDF8]/50"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="denova-login-password" className="block text-xs font-semibold text-slate-300">
                Contraseña
              </label>
              <a
                href="https://denovapharmaceutical.es/wp-login.php?action=lostpassword"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-medium text-[#38BDF8] hover:text-cyan-300 hover:underline transition-colors"
              >
                Restablecer contraseña
              </a>
            </div>
            <div className="relative flex items-center">
              <Lock className="absolute left-3.5 h-4 w-4 text-slate-400 pointer-events-none" />
              <input
                id="denova-login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Tu contraseña de WordPress"
                required
                className="w-full bg-[#070C18] border border-slate-700/80 focus:border-[#0062D2] rounded-xl pl-10 pr-10 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none transition-all focus:ring-1 focus:ring-[#38BDF8]/50"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 text-slate-400 hover:text-slate-200 p-1 cursor-pointer transition-colors"
                aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                title={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3 px-4 rounded-xl bg-gradient-to-r from-[#0062D2] to-[#00B4D8] hover:opacity-95 text-white font-bold text-sm shadow-lg shadow-[#0062D2]/30 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 active:scale-[0.98]"
          >
            {loading
              ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Verificando credenciales...</span>
                </>
              )
              : (
                <>
                  <span>Iniciar Sesión</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5 text-[#38BDF8] shrink-0" />
          <span>Sesión sincronizada con WordPress · Historial multi-dispositivo</span>
        </div>
      </div>
    </div>
  )
}
