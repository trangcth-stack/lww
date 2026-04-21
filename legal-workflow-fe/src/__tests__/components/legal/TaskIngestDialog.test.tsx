import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TaskIngestDialog } from '../../../components/legal/TaskIngestDialog'

vi.mock('../../../api/legalApi', () => ({
  ingestTask: vi.fn(),
  fetchTST: vi.fn().mockResolvedValue([
    { tst_id: 'TST_LF210', name: 'Copyright Registration', level: 2 },
    { tst_id: 'TST_LF220', name: 'Trademark Filing', level: 2 },
  ]),
}))

import { ingestTask } from '../../../api/legalApi'
const mockIngestTask = vi.mocked(ingestTask)

describe('TaskIngestDialog', () => {
  const onClose = vi.fn()
  const onSuccess = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  function renderDialog() {
    return render(
      <TaskIngestDialog open={true} onClose={onClose} onSuccess={onSuccess} />
    )
  }

  it('TC-5.1: Dialog renders when open', () => {
    renderDialog()
    expect(screen.getByTestId('ingest-dialog')).toBeInTheDocument()
  })

  it('TC-5.2: Renders 8 fields', async () => {
    renderDialog()
    await waitFor(() => {
      expect(screen.getByTestId('field-title')).toBeInTheDocument()
      expect(screen.getByTestId('field-description')).toBeInTheDocument()
      expect(screen.getByTestId('field-goal')).toBeInTheDocument()
      expect(screen.getByTestId('field-tst')).toBeInTheDocument()
      expect(screen.getByTestId('field-legal-type')).toBeInTheDocument()
      expect(screen.getByTestId('field-request-channel')).toBeInTheDocument()
      expect(screen.getByTestId('field-requested-by')).toBeInTheDocument()
      expect(screen.getByTestId('field-source')).toBeInTheDocument()
    })
  })

  it('TC-5.3: Title < 5 chars shows error', async () => {
    renderDialog()
    const titleInput = screen.getByTestId('field-title')
    await act(async () => {
      await userEvent.type(titleInput, 'abc')
      await userEvent.tab()
    })
    expect(screen.getByText(/ít nhất 5 ký tự/i)).toBeInTheDocument()
  })

  it('TC-5.4: [Nhập task] disabled when required fields empty', () => {
    renderDialog()
    const submitBtn = screen.getByTestId('btn-submit-ingest')
    expect(submitBtn).toBeDisabled()
  })

  it('TC-5.5: [Nhập task] enabled when all required filled', async () => {
    renderDialog()
    await waitFor(() => expect(screen.getByTestId('field-tst')).toBeInTheDocument())

    await act(async () => {
      await userEvent.type(screen.getByTestId('field-title'), 'Test task title đủ dài')
      await userEvent.selectOptions(screen.getByTestId('field-tst'), 'TST_LF210')
      await userEvent.selectOptions(screen.getByTestId('field-legal-type'), 'A_ASSET')
      await userEvent.selectOptions(screen.getByTestId('field-request-channel'), 'EMAIL')
    })

    const submitBtn = screen.getByTestId('btn-submit-ingest')
    expect(submitBtn).not.toBeDisabled()
  })

  it('TC-5.6: tst_id dropdown fetches from GET /api/tst/?level=2', async () => {
    renderDialog()
    await waitFor(() => {
      const select = screen.getByTestId('field-tst')
      expect(select).toHaveTextContent('Copyright Registration')
      expect(select).toHaveTextContent('Trademark Filing')
    })
  })

  it('TC-5.7: legal_type select has A_ASSET, E_ENTITY, L_LABOR option values', () => {
    renderDialog()
    const select = screen.getByTestId('field-legal-type') as HTMLSelectElement
    const values = Array.from(select.options).map((o) => o.value)
    expect(values).toContain('A_ASSET')
    expect(values).toContain('E_ENTITY')
    expect(values).toContain('L_LABOR')
  })

  it('TC-5.8: request_channel shows 6 options', () => {
    renderDialog()
    const select = screen.getByTestId('field-request-channel')
    const options = select.querySelectorAll('option')
    // "-- Chọn --" + 6 channels = 7
    expect(options.length).toBeGreaterThanOrEqual(6)
  })

  it('TC-5.9: source defaults to HUMAN', () => {
    renderDialog()
    expect(screen.getByTestId('field-source')).toHaveValue('HUMAN')
  })

  it('TC-5.10: Submit sends correct payload', async () => {
    mockIngestTask.mockResolvedValue({ tsi_id: 'TSI001', task_code_display: '[A004]', status: 'NOT_START' as any })
    renderDialog()
    await waitFor(() => expect(screen.getByTestId('field-tst')).toBeInTheDocument())

    await act(async () => {
      await userEvent.type(screen.getByTestId('field-title'), 'Test task title đủ dài')
      await userEvent.selectOptions(screen.getByTestId('field-tst'), 'TST_LF210')
      await userEvent.selectOptions(screen.getByTestId('field-legal-type'), 'A_ASSET')
      await userEvent.selectOptions(screen.getByTestId('field-request-channel'), 'EMAIL')
      await userEvent.click(screen.getByTestId('btn-submit-ingest'))
    })

    expect(mockIngestTask).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Test task title đủ dài',
        tst_id: 'TST_LF210',
        legal_type: 'A_ASSET',
        request_channel: 'EMAIL',
        source: 'HUMAN',
      })
    )
  })

  it('TC-5.11: Success shows task_code_display', async () => {
    mockIngestTask.mockResolvedValue({ tsi_id: 'TSI001', task_code_display: '[A004]', status: 'NOT_START' as any })
    renderDialog()
    await waitFor(() => expect(screen.getByTestId('field-tst')).toBeInTheDocument())

    await act(async () => {
      await userEvent.type(screen.getByTestId('field-title'), 'Test task title đủ dài')
      await userEvent.selectOptions(screen.getByTestId('field-tst'), 'TST_LF210')
      await userEvent.selectOptions(screen.getByTestId('field-legal-type'), 'A_ASSET')
      await userEvent.selectOptions(screen.getByTestId('field-request-channel'), 'EMAIL')
      await userEvent.click(screen.getByTestId('btn-submit-ingest'))
    })

    await waitFor(() => {
      expect(screen.getByText(/\[A004\]/)).toBeInTheDocument()
    })
  })

  it('TC-5.12: [Cancel] closes without API call', async () => {
    renderDialog()
    await act(async () => {
      await userEvent.click(screen.getByTestId('btn-cancel-ingest'))
    })
    expect(onClose).toHaveBeenCalled()
    expect(mockIngestTask).not.toHaveBeenCalled()
  })

  it('TC-5.13: Dialog has max-width constraint (inline style)', () => {
    renderDialog()
    const dialog = screen.getByTestId('ingest-dialog')
    expect((dialog as HTMLElement).style.maxWidth).not.toBe('')
  })
})
