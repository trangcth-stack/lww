import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DoneChecklist } from '../../../components/legal/DoneChecklist'
import { TaskStatus } from '../../../types/lf410'

vi.mock('../../../api/legalApi', () => ({
  markDone: vi.fn().mockResolvedValue({ tsi_id: 'TSI001', status: 'COMPLETED', follow_up_created: [] }),
}))

import { markDone } from '../../../api/legalApi'
const mockMarkDone = vi.mocked(markDone)

describe('DoneChecklist — Step 11', () => {
  beforeEach(() => vi.clearAllMocks())
  const onDone = vi.fn()

  it('TC-11.1: Visible when IN_PROGRESS', () => {
    render(<DoneChecklist tsiId="TSI001" status={TaskStatus.IN_PROGRESS} onDone={onDone} />)
    expect(screen.getByTestId('done-checklist')).toBeInTheDocument()
  })

  it('TC-11.2: 5 checkboxes with Vietnamese labels', () => {
    render(<DoneChecklist tsiId="TSI001" status={TaskStatus.IN_PROGRESS} onDone={onDone} />)
    expect(screen.getByText('Output đạt Goal?')).toBeInTheDocument()
    expect(screen.getByText('Requester đã confirm?')).toBeInTheDocument()
    expect(screen.getByText('Files đã lưu Drive?')).toBeInTheDocument()
    expect(screen.getByText('Drive link đã điền NOWA200?')).toBeInTheDocument()
    expect(screen.getByText('Follow-up tasks?')).toBeInTheDocument()
  })

  it('TC-11.3: Submit disabled if items 1-4 not all checked', () => {
    render(<DoneChecklist tsiId="TSI001" status={TaskStatus.IN_PROGRESS} onDone={onDone} />)
    expect(screen.getByTestId('btn-submit-done')).toBeDisabled()
  })

  it('TC-11.4: Submit enabled when 1-4 checked (5 unchecked OK)', async () => {
    render(<DoneChecklist tsiId="TSI001" status={TaskStatus.IN_PROGRESS} onDone={onDone} />)
    await act(async () => {
      await userEvent.click(screen.getByTestId('check-output'))
      await userEvent.click(screen.getByTestId('check-requester'))
      await userEvent.click(screen.getByTestId('check-files'))
      await userEvent.click(screen.getByTestId('check-drive'))
    })
    expect(screen.getByTestId('btn-submit-done')).not.toBeDisabled()
  })

  it('TC-11.5: drive_link_filled → shows URL input', async () => {
    render(<DoneChecklist tsiId="TSI001" status={TaskStatus.IN_PROGRESS} onDone={onDone} />)
    await act(async () => {
      await userEvent.click(screen.getByTestId('check-drive'))
    })
    expect(screen.getByTestId('field-drive-link')).toBeInTheDocument()
  })

  it('TC-11.6: follow_up_tasks_identified → shows follow-up form', async () => {
    render(<DoneChecklist tsiId="TSI001" status={TaskStatus.IN_PROGRESS} onDone={onDone} />)
    await act(async () => {
      await userEvent.click(screen.getByTestId('check-followup'))
    })
    expect(screen.getByTestId('btn-add-followup')).toBeInTheDocument()
  })

  it('TC-11.7: [+ Thêm task] adds row', async () => {
    render(<DoneChecklist tsiId="TSI001" status={TaskStatus.IN_PROGRESS} onDone={onDone} />)
    await act(async () => {
      await userEvent.click(screen.getByTestId('check-followup'))
      await userEvent.click(screen.getByTestId('btn-add-followup'))
    })
    expect(screen.getByTestId('followup-0')).toBeInTheDocument()
  })

  it('TC-11.8: Payload matches AP §6.4.6', async () => {
    render(<DoneChecklist tsiId="TSI001" status={TaskStatus.IN_PROGRESS} onDone={onDone} />)
    await act(async () => {
      await userEvent.click(screen.getByTestId('check-output'))
      await userEvent.click(screen.getByTestId('check-requester'))
      await userEvent.click(screen.getByTestId('check-files'))
      await userEvent.click(screen.getByTestId('check-drive'))
      await userEvent.click(screen.getByTestId('btn-submit-done'))
    })
    expect(mockMarkDone).toHaveBeenCalledWith('TSI001', expect.objectContaining({
      output_meets_goal: true,
      requester_confirmed: true,
      files_saved_drive: true,
      drive_link_filled: true,
      follow_up_tasks_identified: false,
      follow_up_tasks: [],
    }))
  })

  it('TC-11.9: Error handling', async () => {
    mockMarkDone.mockRejectedValueOnce(new Error('fail'))
    render(<DoneChecklist tsiId="TSI001" status={TaskStatus.IN_PROGRESS} onDone={onDone} />)
    await act(async () => {
      await userEvent.click(screen.getByTestId('check-output'))
      await userEvent.click(screen.getByTestId('check-requester'))
      await userEvent.click(screen.getByTestId('check-files'))
      await userEvent.click(screen.getByTestId('check-drive'))
      await userEvent.click(screen.getByTestId('btn-submit-done'))
    })
    await waitFor(() => {
      expect(screen.getByText(/lỗi/i)).toBeInTheDocument()
    })
  })

  it('TC-11.10: Success calls onDone', async () => {
    render(<DoneChecklist tsiId="TSI001" status={TaskStatus.IN_PROGRESS} onDone={onDone} />)
    await act(async () => {
      await userEvent.click(screen.getByTestId('check-output'))
      await userEvent.click(screen.getByTestId('check-requester'))
      await userEvent.click(screen.getByTestId('check-files'))
      await userEvent.click(screen.getByTestId('check-drive'))
      await userEvent.click(screen.getByTestId('btn-submit-done'))
    })
    await waitFor(() => { expect(onDone).toHaveBeenCalled() })
  })
})
