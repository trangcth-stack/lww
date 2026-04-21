import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EscalationButton } from '../../../components/legal/EscalationButton'
import { TaskStatus } from '../../../types/lf410'

vi.mock('../../../api/legalApi', () => ({
  escalateTask: vi.fn().mockResolvedValue(undefined),
}))

import { escalateTask } from '../../../api/legalApi'
const mockEscalate = vi.mocked(escalateTask)

describe('EscalationButton — Step 10', () => {
  beforeEach(() => vi.clearAllMocks())
  const onEscalated = vi.fn()

  it('TC-10.1: Visible when IN_PROGRESS', () => {
    render(<EscalationButton tsiId="TSI001" status={TaskStatus.IN_PROGRESS} onEscalated={onEscalated} />)
    expect(screen.getByTestId('btn-escalate')).toBeInTheDocument()
  })

  it('TC-10.2: Hidden when not IN_PROGRESS', () => {
    render(<EscalationButton tsiId="TSI001" status={TaskStatus.NOT_START} onEscalated={onEscalated} />)
    expect(screen.queryByTestId('btn-escalate')).not.toBeInTheDocument()
  })

  it('TC-10.3: Click opens dialog', async () => {
    render(<EscalationButton tsiId="TSI001" status={TaskStatus.IN_PROGRESS} onEscalated={onEscalated} />)
    await act(async () => { await userEvent.click(screen.getByTestId('btn-escalate')) })
    expect(screen.getByTestId('escalation-dialog')).toBeInTheDocument()
  })

  it('TC-10.4: Min 10 chars validation', async () => {
    render(<EscalationButton tsiId="TSI001" status={TaskStatus.IN_PROGRESS} onEscalated={onEscalated} />)
    await act(async () => { await userEvent.click(screen.getByTestId('btn-escalate')) })
    const input = screen.getByTestId('field-blocker-desc')
    await act(async () => {
      await userEvent.type(input, 'short')
      await userEvent.tab()
    })
    expect(screen.getByText(/ít nhất 10 ký tự/i)).toBeInTheDocument()
  })

  it('TC-10.5: FORBIDDEN words error', async () => {
    render(<EscalationButton tsiId="TSI001" status={TaskStatus.IN_PROGRESS} onEscalated={onEscalated} />)
    await act(async () => { await userEvent.click(screen.getByTestId('btn-escalate')) })
    const input = screen.getByTestId('field-blocker-desc')
    await act(async () => {
      await userEvent.type(input, 'dang lam viec nay')
      await userEvent.tab()
    })
    expect(screen.getByText(/không được dùng/i)).toBeInTheDocument()
  })

  it('TC-10.6: Default target LEGAL_MANAGER', async () => {
    render(<EscalationButton tsiId="TSI001" status={TaskStatus.IN_PROGRESS} onEscalated={onEscalated} />)
    await act(async () => { await userEvent.click(screen.getByTestId('btn-escalate')) })
    expect(screen.getByTestId('field-escalation-target')).toHaveValue('LEGAL_MANAGER')
  })

  it('TC-10.7: Correct payload', async () => {
    render(<EscalationButton tsiId="TSI001" status={TaskStatus.IN_PROGRESS} onEscalated={onEscalated} />)
    await act(async () => { await userEvent.click(screen.getByTestId('btn-escalate')) })
    const input = screen.getByTestId('field-blocker-desc')
    await act(async () => {
      await userEvent.type(input, 'Chờ VP ký hợp đồng từ tuần trước')
      await userEvent.click(screen.getByTestId('btn-submit-escalation'))
    })
    expect(mockEscalate).toHaveBeenCalledWith('TSI001', {
      blocker_description: 'Chờ VP ký hợp đồng từ tuần trước',
      escalation_target: 'LEGAL_MANAGER',
    })
  })

  it('TC-10.8: Success closes dialog', async () => {
    render(<EscalationButton tsiId="TSI001" status={TaskStatus.IN_PROGRESS} onEscalated={onEscalated} />)
    await act(async () => { await userEvent.click(screen.getByTestId('btn-escalate')) })
    await act(async () => {
      await userEvent.type(screen.getByTestId('field-blocker-desc'), 'Chờ VP ký hợp đồng từ tuần trước')
      await userEvent.click(screen.getByTestId('btn-submit-escalation'))
    })
    await waitFor(() => {
      expect(screen.queryByTestId('escalation-dialog')).not.toBeInTheDocument()
    })
  })

  it('TC-10.9: Cancel closes without API', async () => {
    render(<EscalationButton tsiId="TSI001" status={TaskStatus.IN_PROGRESS} onEscalated={onEscalated} />)
    await act(async () => { await userEvent.click(screen.getByTestId('btn-escalate')) })
    await act(async () => { await userEvent.click(screen.getByTestId('btn-cancel-escalation')) })
    expect(screen.queryByTestId('escalation-dialog')).not.toBeInTheDocument()
    expect(mockEscalate).not.toHaveBeenCalled()
  })
})
