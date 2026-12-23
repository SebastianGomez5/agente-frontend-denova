'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import type { FC } from 'react'
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  X,
  Sparkles,
  ArrowUp,
  Square,
  AlertCircle,
} from 'lucide-react'
import { cleanTextForSpeech, removeDuplicateResponse } from '@/utils/voice'

export interface IVoiceModalProps {
  isOpen: boolean
  onClose: () => void
  speechRate?: number
  darkMode?: boolean
  onSendVoiceMessage: (
    message: string,
    callbacks?: {
      onChunk?: (chunk: string) => void
      onComplete?: (fullText: string) => void
      onError?: (err: any) => void
      onThought?: (status: string) => void
    },
  ) => Promise<void>
}

type VoiceState = 'idle' | 'listening' | 'processing' | 'speaking'

export const VoiceModal: FC<IVoiceModalProps> = ({
  isOpen,
  onClose,
  speechRate = 1.0,
  darkMode = true,
  onSendVoiceMessage,
}) => {
  const [voiceState, setVoiceState] = useState<VoiceState>('idle')
  const [transcript, setTranscript] = useState('')
  const [lastResponse, setLastResponse] = useState('')
  const [processingStatus, setProcessingStatus] = useState('')
  const [isMuted, setIsMuted] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([])

  const recognitionRef = useRef<any>(null)
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const voiceStateRef = useRef<VoiceState>('idle')
  voiceStateRef.current = voiceState

  const onSendVoiceMessageRef = useRef(onSendVoiceMessage)
  onSendVoiceMessageRef.current = onSendVoiceMessage

  const isMutedRef = useRef(isMuted)
  isMutedRef.current = isMuted

  const speechRateRef = useRef(speechRate)
  speechRateRef.current = speechRate

  const currentUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null)
  const resumeIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const startListeningRef = useRef<() => void>(() => {})
  const stopListeningRef = useRef<() => void>(() => {})
  const stopSpeakingRef = useRef<() => void>(() => {})
  const submitQueryRef = useRef<(text: string) => void>(() => {})
  const speakResponseRef = useRef<(text: string) => void>(() => {})

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) { return }

    const updateVoices = () => {
      const voices = window.speechSynthesis.getVoices()
      const spanishVoices = voices.filter(v => v.lang.toLowerCase().startsWith('es'))
      setAvailableVoices(spanishVoices.length > 0 ? spanishVoices : voices)
    }

    updateVoices()
    window.speechSynthesis.onvoiceschanged = updateVoices
  }, [])

  const getPreferredVoice = useCallback((): SpeechSynthesisVoice | null => {
    const voices = availableVoices.length > 0
      ? availableVoices
      : (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis.getVoices() : [])
    if (voices.length === 0) { return null }

    const spanishVoices = voices.filter(v => v.lang.toLowerCase().startsWith('es'))
    const pool = spanishVoices.length > 0 ? spanishVoices : voices

    const femaleVoice = pool.find(v =>
      /monica|paulina|sabina|lucia|elena|sofia|female|helena|laura|mia|rosa|paloma|elvira/i.test(v.name),
    )
    return femaleVoice || pool[0] || null
  }, [availableVoices])

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (resumeIntervalRef.current) {
        clearInterval(resumeIntervalRef.current)
        resumeIntervalRef.current = null
      }
      try {
        window.speechSynthesis.cancel()
      }
      catch {
        // ignore
      }
      currentUtteranceRef.current = null
    }
  }, [])
  stopSpeakingRef.current = stopSpeaking

  const stopListening = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current)
      silenceTimerRef.current = null
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onresult = null
        recognitionRef.current.onerror = null
        recognitionRef.current.onend = null
        recognitionRef.current.stop()
      }
      catch {
        // ignore
      }
      recognitionRef.current = null
    }
  }, [])
  stopListeningRef.current = stopListening

  const speakResponse = useCallback((rawText: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || isMutedRef.current) {
      setVoiceState('listening')
      setTimeout(() => {
        if (voiceStateRef.current !== 'idle') {
          startListeningRef.current()
        }
      }, 300)
      return
    }

    stopSpeaking()

    const deduplicated = removeDuplicateResponse(rawText)
    const cleanText = cleanTextForSpeech(deduplicated)

    if (!cleanText) {
      setTimeout(() => {
        if (voiceStateRef.current !== 'idle') {
          startListeningRef.current()
        }
      }, 400)
      return
    }

    setVoiceState('speaking')
    setLastResponse(deduplicated)

    try {
      window.speechSynthesis.cancel()
      window.speechSynthesis.resume()
    }
    catch {
      // ignore
    }

    const utterance = new SpeechSynthesisUtterance(cleanText)
    currentUtteranceRef.current = utterance
    utterance.lang = 'es-ES'
    utterance.rate = speechRateRef.current || 1.0
    utterance.pitch = 1.02

    const voice = getPreferredVoice()
    if (voice) {
      utterance.voice = voice
    }

    // Keep-alive interval to prevent Chrome SpeechSynthesis freezing on long responses
    if (resumeIntervalRef.current) {
      clearInterval(resumeIntervalRef.current)
    }
    resumeIntervalRef.current = setInterval(() => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
          window.speechSynthesis.pause()
          window.speechSynthesis.resume()
        }
      }
    }, 4500)

    const finishSpeaking = () => {
      if (resumeIntervalRef.current) {
        clearInterval(resumeIntervalRef.current)
        resumeIntervalRef.current = null
      }
      currentUtteranceRef.current = null
      setTimeout(() => {
        if (voiceStateRef.current !== 'idle') {
          startListeningRef.current()
        }
      }, 400)
    }

    utterance.onend = finishSpeaking
    utterance.onerror = finishSpeaking

    window.speechSynthesis.speak(utterance)
  }, [getPreferredVoice, stopSpeaking])
  speakResponseRef.current = speakResponse

  const submitQuery = useCallback(async (queryText: string) => {
    const trimmed = queryText.trim()
    if (!trimmed) {
      startListeningRef.current()
      return
    }

    stopListening()
    stopSpeaking()
    setVoiceState('processing')
    setProcessingStatus('Consultando con Amyet IA...')
    setErrorMsg(null)

    try {
      let accumulatedResponse = ''
      await onSendVoiceMessageRef.current(trimmed, {
        onThought: (status) => {
          setProcessingStatus(`Amyet IA: ${status}`)
        },
        onChunk: (chunk) => {
          accumulatedResponse += chunk
          setLastResponse(accumulatedResponse)
        },
        onComplete: (fullText) => {
          const finalAnswer = fullText || accumulatedResponse
          setProcessingStatus('')
          setLastResponse(finalAnswer)
          speakResponseRef.current(finalAnswer)
        },
        onError: () => {
          setErrorMsg('Error al comunicar con Amyet IA. Intentando de nuevo...')
          setProcessingStatus('')
          setTimeout(() => startListeningRef.current(), 1500)
        },
      })
    }
    catch {
      setErrorMsg('No se pudo enviar tu consulta por voz.')
      setProcessingStatus('')
      setTimeout(() => startListeningRef.current(), 1500)
    }
  }, [stopListening, stopSpeaking])
  submitQueryRef.current = submitQuery

  const startListening = useCallback(() => {
    stopSpeaking()
    setErrorMsg(null)

    if (typeof window === 'undefined') { return }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRecognition) {
      setErrorMsg('Tu navegador no soporta reconocimiento de voz nativo. Usa Chrome o Edge.')
      setVoiceState('idle')
      return
    }

    try {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.onresult = null
          recognitionRef.current.onerror = null
          recognitionRef.current.onend = null
          recognitionRef.current.abort()
        }
        catch {
          // ignore
        }
        recognitionRef.current = null
      }

      const recognition = new SpeechRecognition()
      recognition.continuous = true
      recognition.interimResults = true
      recognition.lang = 'es-ES'

      recognition.onstart = () => {
        setVoiceState('listening')
        setTranscript('')
      }

      recognition.onresult = (event: any) => {
        let currentText = ''
        for (let i = 0; i < event.results.length; i++) {
          currentText += event.results[i][0].transcript
        }

        if (currentText.trim()) {
          setTranscript(currentText)

          if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current)
          }

          silenceTimerRef.current = setTimeout(() => {
            const finalQuery = currentText.trim()
            if (finalQuery.length > 1) {
              submitQueryRef.current(finalQuery)
            }
          }, 1500)
        }
      }

      recognition.onerror = (event: any) => {
        if (event.error === 'not-allowed') {
          setErrorMsg('Permiso de micrófono denegado. Permite el acceso en el navegador para hablar.')
          setVoiceState('idle')
        }
        else if (event.error !== 'aborted' && event.error !== 'no-speech') {
          if (voiceStateRef.current === 'listening') {
            setTimeout(() => {
              if (voiceStateRef.current === 'listening') {
                startListeningRef.current()
              }
            }, 300)
          }
        }
      }

      recognition.onend = () => {
        if (voiceStateRef.current === 'listening') {
          setTimeout(() => {
            if (voiceStateRef.current === 'listening') {
              startListeningRef.current()
            }
          }, 150)
        }
      }

      recognitionRef.current = recognition
      recognition.start()
    }
    catch {
      setErrorMsg('No se pudo activar el micrófono.')
      setVoiceState('idle')
    }
  }, [stopSpeaking])
  startListeningRef.current = startListening

  useEffect(() => {
    if (isOpen) {
      setTranscript('')
      setLastResponse('')
      setErrorMsg(null)
      startListeningRef.current()
    }
    else {
      stopListeningRef.current()
      stopSpeakingRef.current()
      setVoiceState('idle')
    }

    return () => {
      stopListeningRef.current()
      stopSpeakingRef.current()
    }
  }, [isOpen])

  if (!isOpen) { return null }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-2xl p-4">
      <div
        className={`relative w-full max-w-xl rounded-3xl p-6 sm:p-8 text-center border shadow-2xl flex flex-col items-center justify-between min-h-[540px] sm:min-h-[580px] overflow-hidden transition-all ${
          darkMode ? 'bg-[#080F1E] border-slate-800 text-white shadow-black/90' : 'bg-white border-slate-200 text-slate-900 shadow-xl'
        }`}
      >
        <div
          className={`absolute inset-0 bg-gradient-to-b from-[#0062D2]/25 to-[#00B4D8]/15 pointer-events-none blur-3xl transition-opacity duration-700 ${
            voiceState === 'listening' ? 'opacity-65' : voiceState === 'speaking' ? 'opacity-80' : 'opacity-25'
          }`}
        />

        <div className="w-full flex items-center justify-between z-10">
          <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-full border text-xs font-semibold bg-slate-900/70 border-slate-700/60 text-slate-100">
            <img
              src="/images/amyet-bot.png"
              alt="Amyet IA"
              className="h-5 w-5 rounded-full object-contain bg-white p-0.5"
            />
            <span>Amyet IA</span>
            <span className="text-[10px] font-mono text-[#38BDF8]">Manos Libres</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-800/80 text-slate-400 hover:text-white transition-colors cursor-pointer"
            title="Cerrar modo de voz"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-col items-center justify-center my-auto z-10 w-full max-w-md">
          <div className="mb-6 flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium border bg-slate-900/60 backdrop-blur-md border-slate-800">
            <span
              className={`h-2 w-2 rounded-full ${
                voiceState === 'listening'
                  ? 'bg-emerald-400 animate-ping'
                  : voiceState === 'speaking'
                    ? 'bg-[#38BDF8] animate-pulse'
                    : voiceState === 'processing'
                      ? 'bg-amber-400 animate-spin'
                      : 'bg-slate-500'
              }`}
            />
            <span className="text-slate-200 text-[11px] font-mono">
              {voiceState === 'listening' && 'Te escucho... habla naturalmente'}
              {voiceState === 'processing' && (processingStatus || 'Procesando con Amyet IA...')}
              {voiceState === 'speaking' && 'Amyet IA respondiendo...'}
              {voiceState === 'idle' && 'En pausa'}
            </span>
          </div>

          <div
            onClick={() => {
              if (voiceState === 'speaking') {
                stopSpeaking()
                startListening()
              }
              else if (voiceState === 'listening' && transcript.trim()) {
                submitQuery(transcript)
              }
              else if (voiceState === 'idle') {
                startListening()
              }
            }}
            className="relative flex items-center justify-center cursor-pointer group py-4 select-none"
          >
            <div
              className={`absolute h-48 w-48 rounded-full border transition-all duration-700 ${
                voiceState === 'listening'
                  ? 'border-emerald-400/25 scale-110 animate-ping'
                  : voiceState === 'speaking'
                    ? 'border-[#38BDF8]/40 scale-125 animate-pulse'
                    : 'border-slate-700/60 scale-95'
              }`}
            />
            <div
              className={`absolute h-36 w-36 rounded-full transition-all duration-500 ${
                voiceState === 'listening'
                  ? 'bg-emerald-500/15 animate-pulse'
                  : voiceState === 'speaking'
                    ? 'bg-[#00B4D8]/20 animate-pulse scale-110'
                    : 'bg-slate-800/40'
              }`}
            />

            <div
              className={`relative h-28 w-28 sm:h-32 sm:w-32 rounded-full p-1 bg-gradient-to-tr ${
                voiceState === 'listening'
                  ? 'from-emerald-400 via-[#00B4D8] to-[#0062D2] shadow-emerald-500/40'
                  : voiceState === 'speaking'
                    ? 'from-[#0062D2] via-[#00B4D8] to-indigo-400 shadow-[#0062D2]/50'
                    : 'from-amber-400 via-orange-500 to-rose-500 shadow-amber-500/40'
              } shadow-2xl flex items-center justify-center transition-all duration-300 group-hover:scale-105`}
            >
              <div className="h-full w-full rounded-full bg-white flex items-center justify-center p-2 overflow-hidden">
                <img
                  src="/images/amyet-bot.png"
                  alt="Amyet IA"
                  className="h-full w-full object-contain"
                />
              </div>

              <div className="absolute inset-0 rounded-full bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                {voiceState === 'speaking'
                  ? <Square className="h-8 w-8 text-white fill-white drop-shadow-md" />
                  : <ArrowUp className="h-8 w-8 text-white drop-shadow-md" />}
              </div>
            </div>
          </div>

          <div className="w-full min-h-[92px] max-h-36 overflow-y-auto px-4 py-3 mt-4 rounded-2xl bg-slate-900/65 border border-slate-800/80 backdrop-blur-md text-center flex flex-col items-center justify-center">
            {voiceState === 'listening' && (
              <p className="text-sm sm:text-base font-medium text-slate-100 leading-relaxed italic">
                {transcript || (
                  <span className="text-slate-400 not-italic text-xs sm:text-sm">
                    Habla naturalmente... al hacer una pausa se enviará automáticamente a Amyet IA
                  </span>
                )}
              </p>
            )}

            {voiceState === 'processing' && (
              <div className="flex items-center gap-2 text-amber-300 text-sm font-medium">
                <Sparkles className="h-4 w-4 animate-spin text-amber-400" />
                <span>{processingStatus || 'Consultando con Amyet IA...'}</span>
              </div>
            )}

            {voiceState === 'speaking' && (
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed max-h-28 overflow-y-auto">
                {lastResponse || 'Hablando...'}
              </p>
            )}

            {voiceState === 'idle' && !errorMsg && (
              <p className="text-xs text-slate-400">Presiona el micrófono para iniciar la conversación</p>
            )}

            {errorMsg && (
              <div className="flex items-center gap-2 text-rose-400 text-xs font-medium">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>
        </div>

        <div className="w-full flex items-center justify-between gap-4 pt-4 border-t border-slate-800/80 z-10">
          <button
            type="button"
            onClick={() => {
              if (!isMuted) { stopSpeaking() }
              setIsMuted(!isMuted)
            }}
            className={`p-2.5 rounded-full border transition-all cursor-pointer ${
              isMuted
                ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                : 'bg-slate-900/80 text-slate-300 border-slate-700/60 hover:bg-slate-800'
            }`}
            title={isMuted ? 'Activar voz de Amyet' : 'Silenciar voz de Amyet'}
          >
            {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <div className="flex items-center gap-2">
            {voiceState === 'speaking'
              ? (
                <button
                  type="button"
                  onClick={() => {
                    stopSpeaking()
                    startListening()
                  }}
                  className="px-5 py-2.5 rounded-full bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold flex items-center gap-2 border border-slate-700 shadow-md transition-all cursor-pointer"
                >
                  <Square className="h-3.5 w-3.5 fill-white" />
                  <span>Interrumpir</span>
                </button>
              )
              : voiceState === 'listening'
                ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (transcript.trim()) {
                        submitQuery(transcript)
                      }
                      else {
                        stopListening()
                        setVoiceState('idle')
                      }
                    }}
                    className={`px-5 py-2.5 rounded-full text-xs font-semibold flex items-center gap-2 shadow-lg transition-all cursor-pointer ${
                      transcript.trim()
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold'
                        : 'bg-rose-600/85 hover:bg-rose-600 text-white border border-rose-500/40'
                    }`}
                  >
                    {transcript.trim()
                      ? (
                        <>
                          <ArrowUp className="h-4 w-4" />
                          <span>Enviar ahora</span>
                        </>
                      )
                      : (
                        <>
                          <MicOff className="h-4 w-4" />
                          <span>Pausar micrófono</span>
                        </>
                      )}
                  </button>
                )
                : (
                  <button
                    type="button"
                    onClick={startListening}
                    disabled={voiceState === 'processing'}
                    className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#0062D2] to-[#00B4D8] hover:opacity-95 text-white text-xs font-bold flex items-center gap-2 shadow-lg transition-all cursor-pointer disabled:opacity-50"
                  >
                    <Mic className="h-4 w-4" />
                    <span>Hablar ahora</span>
                  </button>
                )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-full bg-rose-600/20 hover:bg-rose-600/35 text-rose-300 border border-rose-500/30 text-xs font-semibold transition-colors cursor-pointer"
          >
            Finalizar
          </button>
        </div>
      </div>
    </div>
  )
}

export default VoiceModal
