/**
 * @jest-environment jsdom
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'

import DayDebriefChip from '../DayDebriefChip'
import { upsertDayDebriefNota } from '../../services/dayDebriefClient'

jest.mock('../Toast', () => ({
  useToast: () => ({
    error: jest.fn(),
    success: jest.fn(),
    info: jest.fn(),
    warning: jest.fn()
  })
}))

jest.mock('../../hooks/useAtlasAccess', () => ({
  useAtlasAccess: () => ({
    isAtlasConfigured: true,
    isCheckingAtlasAccess: false
  })
}))

jest.mock('../VoiceRecordButton', () => {
  function MockVoice() {
    return <div data-testid="voice-btn">voice</div>
  }
  return MockVoice
})

describe('DayDebriefChip', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    upsertDayDebriefNota.mockResolvedValue({
      success: true,
      data: { dateKey: '2026-08-06', notaDia: 'Mercado lateral o dia todo.' }
    })
  })

  it('mostra placeholder Nota quando não há debrief', () => {
    render(<DayDebriefChip dateKey="2026-08-06" />)
    expect(screen.getByRole('button', { name: /Debrief/i })).toBeInTheDocument()
    expect(screen.getByText('Nota')).toBeInTheDocument()
  })

  it('mostra prévia quando há nota', () => {
    render(
      <DayDebriefChip
        dateKey="2026-08-06"
        debriefRow={{ date_key: '2026-08-06', nota_dia: 'Perdi disciplina após o almoço.' }}
      />
    )
    expect(screen.getByText(/Perdi disciplina/i)).toBeInTheDocument()
  })

  it('abre popover e salva nota', async () => {
    const onUpdated = jest.fn()
    render(<DayDebriefChip dateKey="2026-08-06" onUpdated={onUpdated} />)

    fireEvent.click(screen.getByRole('button', { name: /Debrief/i }))
    const textarea = screen.getByRole('textbox')
    fireEvent.change(textarea, { target: { value: 'Mercado lateral o dia todo.' } })
    fireEvent.click(screen.getByRole('button', { name: /^Salvar$/i }))

    await waitFor(() => {
      expect(upsertDayDebriefNota).toHaveBeenCalledWith(
        '2026-08-06',
        'Mercado lateral o dia todo.'
      )
      expect(onUpdated).toHaveBeenCalled()
    })
  })
})
