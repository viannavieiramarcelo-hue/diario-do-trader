import { useCallback, useState } from 'react'
import PropTypes from 'prop-types'
import { Loader2, Mic, Square } from 'lucide-react'

import { ATLAS_BYOK_REQUIRED_MESSAGE } from '@shared/atlasAccess.js'
import { blobToBase64 } from '@shared/atlas/voicePolicy.js'
import { useAtlas } from '../hooks/useAtlas'
import { useVoiceRecorder } from '../hooks/useVoiceRecorder'
import { useToast } from './Toast'
import './VoiceRecordButton.css'

function formatElapsed(ms) {
  const totalSec = Math.floor(ms / 1000)
  const min = Math.floor(totalSec / 60)
  const sec = String(totalSec % 60).padStart(2, '0')
  return `${min}:${sec}`
}

/**
 * Grava → transcreve via ATLAS (BYOK) → devolve texto.
 */
export default function VoiceRecordButton({
  onTranscript,
  disabled = false,
  atlasBlocked = false,
  label = 'Falar'
}) {
  const toast = useToast()
  const { transcribeAudio } = useAtlas()
  const [isTranscribing, setIsTranscribing] = useState(false)

  const onError = useCallback(
    (message) => {
      if (message) toast.error(message)
    },
    [toast]
  )

  const { supported, isRecording, elapsedMs, start, stop, cancel } = useVoiceRecorder({
    onError
  })

  const busy = disabled || isTranscribing

  const handleToggle = async () => {
    if (busy) return

    if (atlasBlocked) {
      toast.warning(ATLAS_BYOK_REQUIRED_MESSAGE, 7000)
      return
    }

    if (!supported) {
      toast.error('Seu navegador não suporta gravação de áudio.')
      return
    }

    if (isRecording) {
      const recording = await stop()
      if (!recording) return

      setIsTranscribing(true)
      try {
        const audioBase64 = await blobToBase64(recording.blob)
        const res = await transcribeAudio({
          audioBase64,
          mimeType: recording.mimeType
        })
        if (!res?.success) {
          toast.error(res?.message || 'Falha ao transcrever o áudio.')
          return
        }
        const transcript = String(res.data?.transcript || '').trim()
        if (!transcript) {
          toast.warning('Não foi possível entender o áudio. Tente novamente.')
          return
        }
        onTranscript?.(transcript)
        toast.success('Áudio transcrito.')
      } catch (err) {
        toast.error(err?.message || 'Falha ao transcrever o áudio.')
      } finally {
        setIsTranscribing(false)
      }
      return
    }

    await start()
  }

  if (!supported && !atlasBlocked) {
    return null
  }

  return (
    <div className="voice-record">
      {isRecording ? (
        <span className="voice-record__timer" aria-live="polite">
          {formatElapsed(elapsedMs)}
        </span>
      ) : null}
      {isRecording ? (
        <button
          type="button"
          className="voice-record__btn voice-record__btn--cancel"
          onClick={cancel}
          disabled={isTranscribing}
        >
          Cancelar
        </button>
      ) : null}
      <button
        type="button"
        className={`voice-record__btn ${isRecording ? 'is-recording' : ''} ${
          isTranscribing ? 'is-busy' : ''
        }`}
        onClick={() => void handleToggle()}
        disabled={busy && !isRecording}
        aria-pressed={isRecording}
        title={
          atlasBlocked
            ? 'Configure sua chave Gemini para usar voz'
            : isRecording
              ? 'Parar e transcrever'
              : 'Gravar áudio'
        }
      >
        {isTranscribing ? (
          <>
            <Loader2 size={14} className="spin" aria-hidden />
            <span>Transcrevendo…</span>
          </>
        ) : isRecording ? (
          <>
            <Square size={14} aria-hidden />
            <span>Parar</span>
          </>
        ) : (
          <>
            <Mic size={14} aria-hidden />
            <span>{label}</span>
          </>
        )}
      </button>
    </div>
  )
}

VoiceRecordButton.propTypes = {
  onTranscript: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  atlasBlocked: PropTypes.bool,
  label: PropTypes.string
}
