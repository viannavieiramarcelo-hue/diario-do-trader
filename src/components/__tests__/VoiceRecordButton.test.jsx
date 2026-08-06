/**
 * @jest-environment jsdom
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'

import VoiceRecordButton from '../VoiceRecordButton'

const mockStart = jest.fn()
const mockStop = jest.fn()
const mockCancel = jest.fn()
const mockTranscribeAudio = jest.fn()

jest.mock('../Toast', () => ({
  useToast: () => ({
    error: jest.fn(),
    success: jest.fn(),
    info: jest.fn(),
    warning: jest.fn()
  })
}))

jest.mock('../../hooks/useAtlas', () => ({
  useAtlas: () => ({ transcribeAudio: mockTranscribeAudio })
}))

jest.mock('../../hooks/useVoiceRecorder', () => ({
  useVoiceRecorder: () => ({
    supported: true,
    isRecording: false,
    elapsedMs: 0,
    start: mockStart,
    stop: mockStop,
    cancel: mockCancel
  })
}))

jest.mock('@shared/atlas/voicePolicy.js', () => ({
  blobToBase64: jest.fn(async () => 'YWJj')
}))

describe('VoiceRecordButton', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockStart.mockResolvedValue(true)
    mockStop.mockResolvedValue({
      blob: new Blob(['x'], { type: 'audio/webm' }),
      mimeType: 'audio/webm'
    })
    mockTranscribeAudio.mockResolvedValue({
      success: true,
      data: { transcript: 'Dia lateral' }
    })
  })

  it('inicia gravação ao clicar em Falar', async () => {
    render(<VoiceRecordButton onTranscript={jest.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: /Falar/i }))
    await waitFor(() => expect(mockStart).toHaveBeenCalled())
  })

  it('avisa quando ATLAS está bloqueado', async () => {
    render(<VoiceRecordButton onTranscript={jest.fn()} atlasBlocked />)
    fireEvent.click(screen.getByRole('button', { name: /Falar/i }))
    expect(mockStart).not.toHaveBeenCalled()
  })
})
