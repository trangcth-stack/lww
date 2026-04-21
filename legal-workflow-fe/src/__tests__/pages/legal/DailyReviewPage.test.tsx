import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { DailyReviewPage } from '../../../pages/legal/DailyReviewPage'
import { TaskStatus, UrgencyLevel, ComplexityLevel, LegalType, RequestChannel } from '../../../types/lf410'
import type { DailyReviewResponse, TSIExtended } from '../../../types/lf410'

vi.mock('../../../api/legalApi', () => ({
  fetchDailyReview: vi.fn(),
  fetchEmployees: vi.fn().mockResolvedValue([]),
  coordinateAction: vi.fn(),
}))

// Mock auth store — manager vs non-manager
const mockUser = { emp_code: 'EMP001', emp_name: 'LyNT', role: 'admin', role_legal: 'LEGAL_MANAGER' }
vi.mock('../../../stores/auth.store', () => ({
  useAuthStore: () => ({ user: mockUser }),
}))

import { fetchDailyReview } from '../../../api/legalApi'
const mockFetchDailyReview = vi.mocked(fetchDailyReview)

function makeTSI(overrides: Partial<TSIExtended> & { tsi_id: string; title: string }): TSIExtended {
  return {
    tst_id: 'TST001',
    status: TaskStatus.IN_PROGRESS,
    created_at: '2026-04-15T00:00:00Z',
    updated_at: '2026-04-15T00:00:00Z',
    urgency_level: UrgencyLevel.UT1,
    complexity_level: ComplexityLevel.L2,
    legal_type: LegalType.A_ASSET,
    request_channel: RequestChannel.EMAIL,
    task_code_display: '[A001]',
    pic_name: 'LyNT',
    due_date: '2026-04-20',
    ...overrides,
  }
}

const pastDate = new Date()
pastDate.setDate(pastDate.getDate() - 3)

const mockReviewData: DailyReviewResponse = {
  ut1_tasks: [
    makeTSI({ tsi_id: 'UT1-1', title: 'Khẩn cấp TM filing', task_code_display: '[A010]' }),
  ],
  deadline_tasks: [
    makeTSI({ tsi_id: 'DL-1', title: 'Deadline gần', due_date: '2026-04-18', task_code_display: '[A020]' }),
  ],
  overdue_tasks: [
    makeTSI({ tsi_id: 'OD-1', title: 'Quá hạn NDA', due_date: pastDate.toISOString().slice(0, 10), task_code_display: '[A030]' }),
  ],
  blocker_tasks: [
    {
      ...makeTSI({ tsi_id: 'BK-1', title: 'Bị block đối tác', task_code_display: '[A040]' }),
      blocker_since: '2026-04-10',
      blocker_days: 5,
    },
    {
      ...makeTSI({ tsi_id: 'BK-2', title: 'Chờ tài liệu', task_code_display: '[A041]' }),
      blocker_since: '2026-04-14',
      blocker_days: 1,
    },
  ],
  workload: [
    { emp_id: 'EMP001', emp_name: 'LyNT', task_count: 8 },
    { emp_id: 'EMP002', emp_name: 'TrangCTH', task_count: 5 },
  ],
}

describe('DailyReviewPage — Step 16', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockFetchDailyReview.mockResolvedValue(mockReviewData)
    mockUser.role_legal = 'LEGAL_MANAGER'
  })

  function renderPage() {
    return render(
      <MemoryRouter>
        <DailyReviewPage />
      </MemoryRouter>
    )
  }

  it('TC-16.1: Manager-only access — renders page', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('daily-review-page')).toBeInTheDocument()
    })
  })

  it('TC-16.2: Non-manager blocked', () => {
    mockUser.role_legal = 'LEGAL_STAFF'
    renderPage()
    expect(screen.getByText(/Chỉ dành cho Manager/)).toBeInTheDocument()
    expect(screen.queryByTestId('daily-review-page')).not.toBeInTheDocument()
  })

  it('TC-16.3: Date picker defaults today', async () => {
    renderPage()
    const datePicker = await screen.findByTestId('date-picker')
    const today = new Date().toISOString().slice(0, 10)
    expect((datePicker as HTMLInputElement).value).toBe(today)
  })

  it('TC-16.4: UT1 panel correct columns', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('ut1-panel')).toBeInTheDocument()
    })
    const panel = screen.getByTestId('ut1-panel')
    expect(panel).toHaveTextContent('[A010]')
    expect(panel).toHaveTextContent('Khẩn cấp TM filing')
    expect(panel).toHaveTextContent('LyNT')
  })

  it('TC-16.5: Deadline panel ≤ 7 days', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('deadline-panel')).toBeInTheDocument()
    })
    const panel = screen.getByTestId('deadline-panel')
    expect(panel).toHaveTextContent('Deadline gần')
    expect(panel).toHaveTextContent('[A020]')
  })

  it('TC-16.6: Overdue badge', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('overdue-panel')).toBeInTheDocument()
    })
    expect(screen.getByTestId('overdue-panel')).toHaveTextContent('OVERDUE')
  })

  it('TC-16.7: Blocker red when > 2 days', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('blocker-panel')).toBeInTheDocument()
    })
    // blocker_days = 5 → red, blocker_days = 1 → not red
    const redCell = screen.getByTestId('blocker-days-BK-1')
    expect(redCell.className).toMatch(/red/)
    const normalCell = screen.getByTestId('blocker-days-BK-2')
    expect(normalCell.className).not.toMatch(/red/)
  })

  it('TC-16.8: StatusBadge in latest_status (AP TC-15.9)', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('ut1-panel')).toBeInTheDocument()
    })
    // IN_PROGRESS tasks should show "Đang xử lý" StatusBadge
    expect(screen.getByTestId('ut1-panel')).toHaveTextContent('Đang xử lý')
  })

  it('TC-16.9: Empty panels show "Không có task nào"', async () => {
    mockFetchDailyReview.mockResolvedValue({
      ut1_tasks: [],
      deadline_tasks: [],
      overdue_tasks: [],
      blocker_tasks: [],
      workload: [],
    })
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('ut1-panel')).toBeInTheDocument()
    })
    expect(screen.getByTestId('ut1-panel')).toHaveTextContent('Không có task nào')
  })

  it('TC-16.10: Date change re-fetches', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('ut1-panel')).toBeInTheDocument()
    })
    expect(mockFetchDailyReview).toHaveBeenCalledTimes(1)

    const datePicker = screen.getByTestId('date-picker')
    await act(async () => {
      await userEvent.clear(datePicker)
      await userEvent.type(datePicker, '2026-04-14')
    })

    await waitFor(() => {
      expect(mockFetchDailyReview).toHaveBeenCalledWith('2026-04-14')
    })
  })

  // ENRICHED TCs from audit v1.4
  it('TC-16.11: DeadlinePanel renders same columns as UT1', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('deadline-panel')).toBeInTheDocument()
    })
    const panel = screen.getByTestId('deadline-panel')
    expect(panel).toHaveTextContent('Mã')
    expect(panel).toHaveTextContent('Title')
    expect(panel).toHaveTextContent('PIC')
    expect(panel).toHaveTextContent('DDL')
  })

  it('TC-16.12: OverduePanel shows DateCountdown badge', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('overdue-panel')).toBeInTheDocument()
    })
    expect(screen.getByTestId('overdue-panel')).toHaveTextContent('OVERDUE')
  })

  it('TC-16.13: BlockerPanel shows blocker_since + blocker_days columns', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('blocker-panel')).toBeInTheDocument()
    })
    const panel = screen.getByTestId('blocker-panel')
    expect(panel).toHaveTextContent('Blocker từ')
    expect(panel).toHaveTextContent('Số ngày')
    expect(panel).toHaveTextContent('2026-04-10')
    expect(panel).toHaveTextContent('5')
  })

  it('TC-16.14: BlockerPanel blocker_days > 2 renders red text', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('blocker-panel')).toBeInTheDocument()
    })
    const red = screen.getByTestId('blocker-days-BK-1')
    expect(red.className).toMatch(/red/)
  })
})
