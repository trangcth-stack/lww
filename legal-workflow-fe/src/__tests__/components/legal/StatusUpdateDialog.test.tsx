import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StatusUpdateDialog } from '../../../components/legal/StatusUpdateDialog'
import { TaskStatus } from '../../../types/lf410'

vi.mock('../../../api/legalApi', () => ({
  submitStatusUpdate: vi.fn(),
}))

import { submitStatusUpdate } from '../../../api/legalApi'
const mockSubmitStatusUpdate = vi.mocked(submitStatusUpdate)

describe('StatusUpdateDialog — Step 22', () => {
  beforeEach(() => vi.clearAllMocks())

  it('TC-22.1: Button visible when IN_PROGRESS', () => {
    render(
      <StatusUpdateDialog
        tsiId="TSI001"
        status={TaskStatus.IN_PROGRESS}
        onUpdated={() => {}}
      />
    )
    expect(screen.getByTestId('btn-status-update')).toBeInTheDocument()
  })

  it('TC-22.1b: Button hidden when NOT IN_PROGRESS', () => {
    render(
      <StatusUpdateDialog
        tsiId="TSI001"
        status={TaskStatus.NOT_START}
        onUpdated={() => {}}
      />
    )
    expect(screen.queryByTestId('btn-status-update')).not.toBeInTheDocument()
  })

  it('TC-22.2: done_description min 10 chars', async () => {
    render(
      <StatusUpdateDialog tsiId="TSI001" status={TaskStatus.IN_PROGRESS} onUpdated={() => {}} />
    )
    await act(async () => {
      await userEvent.click(screen.getByTestId('btn-status-update'))
    })
    const input = screen.getByTestId('field-done_description')
    await act(async () => {
      await userEvent.type(input, 'short')
    })
    // Also fill next_step with valid content
    await act(async () => {
      await userEvent.type(screen.getByTestId('field-next_step'), 'Bước tiếp theo đủ dài')
    })
    expect(screen.getByTestId('btn-submit-status')).toBeDisabled()
  })

  it('TC-22.3: next_step min 10 chars', async () => {
    render(
      <StatusUpdateDialog tsiId="TSI001" status={TaskStatus.IN_PROGRESS} onUpdated={() => {}} />
    )
    await act(async () => {
      await userEvent.click(screen.getByTestId('btn-status-update'))
    })
    await act(async () => {
      await userEvent.type(screen.getByTestId('field-done_description'), 'Đã soạn thảo hợp đồng')
      await userEvent.type(screen.getByTestId('field-next_step'), 'ngắn')
    })
    expect(screen.getByTestId('btn-submit-status')).toBeDisabled()
  })

  it('TC-22.4: "dang lam" → error', async () => {
    render(
      <StatusUpdateDialog tsiId="TSI001" status={TaskStatus.IN_PROGRESS} onUpdated={() => {}} />
    )
    await act(async () => {
      await userEvent.click(screen.getByTestId('btn-status-update'))
    })
    await act(async () => {
      await userEvent.type(screen.getByTestId('field-done_description'), 'dang lam gi do nhe')
    })
    expect(screen.getByText(/Không được dùng từ lười/)).toBeInTheDocument()
  })

  it('TC-22.5: "In Progress" → error (case-insensitive)', async () => {
    render(
      <StatusUpdateDialog tsiId="TSI001" status={TaskStatus.IN_PROGRESS} onUpdated={() => {}} />
    )
    await act(async () => {
      await userEvent.click(screen.getByTestId('btn-status-update'))
    })
    await act(async () => {
      await userEvent.type(screen.getByTestId('field-done_description'), 'Task In Progress nhe')
    })
    expect(screen.getByText(/Không được dùng từ lười/)).toBeInTheDocument()
  })

  it('TC-22.6: "tbd" → error', async () => {
    render(
      <StatusUpdateDialog tsiId="TSI001" status={TaskStatus.IN_PROGRESS} onUpdated={() => {}} />
    )
    await act(async () => {
      await userEvent.click(screen.getByTestId('btn-status-update'))
    })
    await act(async () => {
      await userEvent.type(screen.getByTestId('field-next_step'), 'tbd sẽ làm sau nha')
    })
    expect(screen.getByText(/Không được dùng từ lười/)).toBeInTheDocument()
  })

  it('TC-22.7: Blocker optional', async () => {
    mockSubmitStatusUpdate.mockResolvedValue(undefined)
    render(
      <StatusUpdateDialog tsiId="TSI001" status={TaskStatus.IN_PROGRESS} onUpdated={() => {}} />
    )
    await act(async () => {
      await userEvent.click(screen.getByTestId('btn-status-update'))
    })
    await act(async () => {
      await userEvent.type(screen.getByTestId('field-done_description'), 'Đã soạn thảo hợp đồng bản 2')
      await userEvent.type(screen.getByTestId('field-next_step'), 'Gửi đối tác review lần 2')
    })
    // No blocker filled — submit should be enabled
    expect(screen.getByTestId('btn-submit-status')).not.toBeDisabled()
  })

  it('TC-22.8: Payload correct (AP §6.4.4)', async () => {
    mockSubmitStatusUpdate.mockResolvedValue(undefined)
    render(
      <StatusUpdateDialog tsiId="TSI001" status={TaskStatus.IN_PROGRESS} onUpdated={() => {}} />
    )
    await act(async () => {
      await userEvent.click(screen.getByTestId('btn-status-update'))
    })
    await act(async () => {
      await userEvent.type(screen.getByTestId('field-done_description'), 'Đã soạn thảo hợp đồng bản final')
      await userEvent.type(screen.getByTestId('field-next_step'), 'Gửi đối tác ký kết trong tuần')
    })
    await act(async () => {
      await userEvent.click(screen.getByTestId('btn-submit-status'))
    })
    await waitFor(() => {
      expect(mockSubmitStatusUpdate).toHaveBeenCalledWith('TSI001', {
        done_description: 'Đã soạn thảo hợp đồng bản final',
        next_step: 'Gửi đối tác ký kết trong tuần',
        blocker: null,
      })
    })
  })

  it('TC-22.9: Success closes + calls onUpdated', async () => {
    mockSubmitStatusUpdate.mockResolvedValue(undefined)
    const onUpdated = vi.fn()
    render(
      <StatusUpdateDialog tsiId="TSI001" status={TaskStatus.IN_PROGRESS} onUpdated={onUpdated} />
    )
    await act(async () => {
      await userEvent.click(screen.getByTestId('btn-status-update'))
    })
    await act(async () => {
      await userEvent.type(screen.getByTestId('field-done_description'), 'Đã soạn thảo hợp đồng bản final')
      await userEvent.type(screen.getByTestId('field-next_step'), 'Gửi đối tác ký kết trong tuần')
    })
    await act(async () => {
      await userEvent.click(screen.getByTestId('btn-submit-status'))
    })
    await waitFor(() => {
      expect(onUpdated).toHaveBeenCalled()
    })
    // Dialog should close
    expect(screen.queryByTestId('field-done_description')).not.toBeInTheDocument()
  })

  it('TC-22.10: blocker non-empty → warning shown (Audit O3)', async () => {
    render(
      <StatusUpdateDialog tsiId="TSI001" status={TaskStatus.IN_PROGRESS} onUpdated={() => {}} />
    )
    await act(async () => {
      await userEvent.click(screen.getByTestId('btn-status-update'))
    })
    await act(async () => {
      await userEvent.type(screen.getByTestId('field-blocker'), 'Đang chờ đối tác')
    })
    expect(screen.getByText(/Blocker sẽ được báo cáo/)).toBeInTheDocument()
  })
})
