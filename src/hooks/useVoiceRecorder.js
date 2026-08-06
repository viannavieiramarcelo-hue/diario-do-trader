import { useCallback, useEffect, useRef, useState } from 'react'

import {
  ATLAS_VOICE_MAX_DURATION_MS,
  pickRecorderMimeType,
  validateAudioBlob
} from '@shared/atlas/voicePolicy.js'

/**
 * Gravação de áudio via MediaRecorder (sem upload — devolve Blob).
 */
export function useVoiceRecorder({
  maxDurationMs = ATLAS_VOICE_MAX_DURATION_MS,
  onError
} = {}) {
  const [status, setStatus] = useState('idle') // idle | recording
  const [elapsedMs, setElapsedMs] = useState(0)
  const [supported, setSupported] = useState(true)

  const mediaRecorderRef = useRef(null)
  const streamRef = useRef(null)
  const chunksRef = useRef([])
  const startedAtRef = useRef(0)
  const tickRef = useRef(null)
  const stopResolverRef = useRef(null)

  const clearTick = () => {
    if (tickRef.current) {
      clearInterval(tickRef.current)
      tickRef.current = null
    }
  }

  const releaseStream = () => {
    streamRef.current?.getTracks?.().forEach((track) => track.stop())
    streamRef.current = null
  }

  useEffect(() => {
    const ok =
      typeof window !== 'undefined' &&
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== 'undefined'
    setSupported(ok)
    return () => {
      clearTick()
      try {
        mediaRecorderRef.current?.stop?.()
      } catch {
        // ignore
      }
      releaseStream()
    }
  }, [])

  const fail = useCallback(
    (message) => {
      onError?.(message)
    },
    [onError]
  )

  const start = useCallback(async () => {
    if (!supported || status === 'recording') return false

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      chunksRef.current = []

      const mimeType = pickRecorderMimeType()
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream)

      mediaRecorderRef.current = recorder

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data)
        }
      }

      recorder.onstop = () => {
        clearTick()
        const blobType = recorder.mimeType || mimeType || 'audio/webm'
        const blob = new Blob(chunksRef.current, { type: blobType })
        chunksRef.current = []
        releaseStream()
        mediaRecorderRef.current = null
        setStatus('idle')
        setElapsedMs(0)

        const resolve = stopResolverRef.current
        stopResolverRef.current = null
        resolve?.({ blob, mimeType: blobType })
      }

      recorder.start(250)
      startedAtRef.current = Date.now()
      setStatus('recording')
      setElapsedMs(0)

      tickRef.current = setInterval(() => {
        const elapsed = Date.now() - startedAtRef.current
        setElapsedMs(elapsed)
        if (elapsed >= maxDurationMs) {
          try {
            recorder.stop()
          } catch {
            // ignore
          }
        }
      }, 200)

      return true
    } catch (err) {
      releaseStream()
      setStatus('idle')
      const name = err?.name || ''
      const raw = typeof err?.message === 'string' ? err.message : ''
      if (
        name === 'NotAllowedError' ||
        name === 'PermissionDeniedError' ||
        /permission denied/i.test(raw)
      ) {
        fail(
          'Microfone bloqueado. Permita o acesso nas configurações do navegador (ícone do cadeado na barra de endereço) e tente de novo.'
        )
      } else if (name === 'NotFoundError') {
        fail('Nenhum microfone encontrado neste dispositivo.')
      } else {
        fail(raw || 'Não foi possível acessar o microfone.')
      }
      return false
    }
  }, [fail, maxDurationMs, status, supported])

  const stop = useCallback(() => {
    const recorder = mediaRecorderRef.current
    if (!recorder || recorder.state === 'inactive') {
      return Promise.resolve(null)
    }

    return new Promise((resolve) => {
      stopResolverRef.current = (payload) => {
        const validation = validateAudioBlob(payload.blob, payload.mimeType)
        if (!validation.valid) {
          fail(validation.error)
          resolve(null)
          return
        }
        resolve({ blob: payload.blob, mimeType: validation.mimeType })
      }
      try {
        recorder.stop()
      } catch (err) {
        stopResolverRef.current = null
        fail(err?.message || 'Falha ao finalizar a gravação.')
        resolve(null)
      }
    })
  }, [fail])

  const cancel = useCallback(() => {
    const recorder = mediaRecorderRef.current
    stopResolverRef.current = () => null
    clearTick()
    try {
      if (recorder && recorder.state !== 'inactive') recorder.stop()
    } catch {
      // ignore
    }
    chunksRef.current = []
    releaseStream()
    mediaRecorderRef.current = null
    setStatus('idle')
    setElapsedMs(0)
  }, [])

  return {
    supported,
    isRecording: status === 'recording',
    elapsedMs,
    start,
    stop,
    cancel
  }
}
