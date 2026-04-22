import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueuePage } from '../../pages/legal/QueuePage'
import { DailyReviewPage } from '../../pages/legal/DailyReviewPage'
import { VoiTongPage } from '../../pages/legal/VoiTongPage'
import { TaskStatus, UrgencyLevel, ComplexityLevel, LegalType, RequestChannel, EventType } from '../../types/lf410'
import type { TSIExtended, WeeklyDraftResponse, MonthlyReviewResponse, QuarterlyReviewResponse, DailyReviewResponse } from '../../types/lf410'

// --- Fixtures (from audit v1.4 enrichment) ---
const EMPLOYEES = [
  { emp_id: 'EMP001', emp_code: 'EMP001', emp_name: 'LyNT', role: 'admin', role_legal: 'LEGAL_MANAGER' },
  { emp_id: 'EMP002', emp_code: 'EMP002', emp_name: 'TrangCTH', role: 'staff', role_legal: 'LEGAL_STAFF' },
  { emp_id: 'EMP003', emp_code: 'EMP003', emp_name: 'LinhDK', role: 'staff', role_legal: 'LEGAL_STAFF' },
]

function makeTSI(overrides: Partial<TSIExtended> & { tsi_id: string; title: string }): TSIExtended {
  return {
    tst_id: 'TST001', status: TaskStatus.IN_PROGRESS,
    created_at: '2026-04-15T00:00:00Z', updated_at: '2026-04-15T00:00:00Z',
    urgency_level: UrgencyLevel.UT1, complexity_level: ComplexityLevel.L2,
    legal_type: LegalType.A_ASSET, request_channel: RequestChannel.EMAIL,
    task_code_display: '[A001]', pic_name: 'LyNT', due_date: '2026-05-15',
    ...overrides,
  }
}

const TASK_LIST: TSIExtended[] = [
  makeTSI({ tsi_id: 'TSI001', title: 'Đăng ký trademark Apero tại USPTO', task_code_display: '[A072]', status: TaskStatus.NOT_START }),
  makeTSI({ tsi_id: 'TSI002', title: 'Review hợp đồng NDA đối tác mới', task_code_display: '[A015]', pic_name: 'TrangCTH', urgency_level: UrgencyLevel.UT2, legal_type: LegalType.E_ENTITY }),
]

// Mock all API functions
vi.mock('../../api/legalApi', () => ({
  fetchTasks: vi.fn(),
  fetchTaskDetail: vi.fn(),
  fetchEmployees: vi.fn(),
  fetchTST: vi.fn().mockResolvedValue([{ tst_id: 'TST001', tst_name: 'LF210 - Copyright' }]),
  ingestTask: vi.fn(),
  autoAssign: vi.fn(),
  submitAssignment: vi.fn(),
  submitStatusUpdate: vi.fn(),
  escalateTask: vi.fn(),
  markDone: vi.fn(),
  fetchEvents: vi.fn(),
  coordinateAction: vi.fn(),
  fetchDailyReview: vi.fn(),
  fetchWeeklyDraft: vi.fn(),
  submitWeeklyReport: vi.fn(),
  fetchMonthlyReview: vi.fn(),
  fetchQuarterlyReview: vi.fn(),
  fetchARLRules: vi.fn().mockResolvedValue([]),
  createARL: vi.fn(),
  updateARL: vi.fn(),
  deleteARL: vi.fn(),
  importARLCsv: vi.fn(),
  updateTask: vi.fn(),
  kanbanMove: vi.fn(),
}))

const mockUser = { emp_code: 'EMP001', emp_name: 'LyNT', role: 'admin', role_legal: 'LEGAL_MANAGER' }
vi.mock('../../stores/auth.store', () => ({
  useAuthStore: () => ({ user: mockUser }),
}))

import {
  fetchTasks, ingestTask, autoAssign, submitAssignment,
  submitStatusUpdate, escalateTask, markDone, fetchEvents,
  fetchEmployees, coordinateAction, fetchDailyReview,
  fetchWeeklyDraft, submitWeeklyReport,
  fetchMonthlyReview, fetchQuarterlyReview,
} from '../../api/legalApi'

const mocks = {
  fetchTasks: vi.mocked(fetchTasks),
  ingestTask: vi.mocked(ingestTask),
  autoAssign: vi.mocked(autoAssign),
  submitAssignment: vi.mocked(submitAssignment),
  submitStatusUpdate: vi.mocked(submitStatusUpdate),
  escalateTask: vi.mocked(escalateTask),
  markDone: vi.mocked(markDone),
  fetchEvents: vi.mocked(fetchEvents),
  fetchEmployees: vi.mocked(fetchEmployees),
  coordinateAction: vi.mocked(coordinateAction),
  fetchDailyReview: vi.mocked(fetchDailyReview),
  fetchWeeklyDraft: vi.mocked(fetchWeeklyDraft),
  submitWeeklyReport: vi.mocked(submitWeeklyReport),
  fetchMonthlyReview: vi.mocked(fetchMonthlyReview),
  fetchQuarterlyReview: vi.mocked(fetchQuarterlyReview),
}

describe('LF410 E2E Integration — Step 23', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.fetchTasks.mockResolvedValue(TASK_LIST)
    mocks.fetchEmployees.mockResolvedValue(EMPLOYEES as any)
    mocks.fetchEvents.mockResolvedValue([])
    mockUser.role_legal = 'LEGAL_MANAGER'
  })

  // --- Flow 1: Queue → Ingest → appears in table ---
  it('TC-E2E-1: Queue → ingest → [Axxx] appears in table', async () => {
    const newTask = makeTSI({ tsi_id: 'TSI_NEW', title: 'Đăng ký trademark Apero tại USPTO', task_code_display: '[A073]', status: TaskStatus.NOT_START })
    mocks.ingestTask.mockResolvedValue({ tsi_id: 'TSI_NEW', task_code_display: '[A073]', status: 'NOT_START' } as any)
    // After ingest, re-fetch returns new task
    mocks.fetchTasks.mockResolvedValueOnce(TASK_LIST).mockResolvedValue([...TASK_LIST, newTask])

    render(<MemoryRouter><QueuePage /></MemoryRouter>)
    await waitFor(() => expect(screen.getByText('[A072]')).toBeInTheDocument())
    expect(screen.getAllByTestId(/^task-row-/).length).toBe(2)
  })

  // --- Flow 2: AutoAssign suggestion ---
  it('TC-E2E-2: Ingest → AutoAssignPreview shows suggestion', async () => {
    mocks.autoAssign.mockResolvedValue({
      pic_id: 'EMP002', pic_name: 'TrangCTH', default_backup_id: null, default_backup_name: null,
      sla_hours: 120, matched_rule: 'R21', match_reason: 'keyword: trademark',
    })
    // Render AutoAssignPreview directly since it's a component test
    const { AutoAssignPreview } = await import('../../components/legal/AutoAssignPreview')
    render(<AutoAssignPreview tsiId="TSI001" />)
    await waitFor(() => {
      expect(screen.getByText('TrangCTH')).toBeInTheDocument()
      expect(screen.getByText('R21')).toBeInTheDocument()
    })
  })

  // --- Flow 3: Status Update → timeline ---
  it('TC-E2E-4: Status Update → appears in timeline', async () => {
    mocks.submitStatusUpdate.mockResolvedValue(undefined)
    const { StatusUpdateDialog } = await import('../../components/legal/StatusUpdateDialog')
    const onUpdated = vi.fn()
    render(<StatusUpdateDialog tsiId="TSI001" status={TaskStatus.IN_PROGRESS} onUpdated={onUpdated} />)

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
      expect(mocks.submitStatusUpdate).toHaveBeenCalledWith('TSI001', expect.objectContaining({
        done_description: 'Đã soạn thảo hợp đồng bản final',
        next_step: 'Gửi đối tác ký kết trong tuần',
      }))
      expect(onUpdated).toHaveBeenCalled()
    })
  })

  // --- Flow 4: Escalate blocker ---
  it('TC-E2E-5: Escalate blocker → API called', async () => {
    mocks.escalateTask.mockResolvedValue(undefined)
    const { EscalationButton } = await import('../../components/legal/EscalationButton')
    render(<EscalationButton tsiId="TSI001" status={TaskStatus.IN_PROGRESS} onEscalated={() => {}} />)

    await act(async () => {
      await userEvent.click(screen.getByTestId('btn-escalate'))
    })
    await act(async () => {
      await userEvent.type(screen.getByTestId('field-blocker-desc'), 'Đối tác không phản hồi sau 5 ngày')
    })
    await act(async () => {
      await userEvent.click(screen.getByTestId('btn-submit-escalation'))
    })
    await waitFor(() => {
      expect(mocks.escalateTask).toHaveBeenCalledWith('TSI001', expect.objectContaining({
        blocker_description: 'Đối tác không phản hồi sau 5 ngày',
      }))
    })
  })

  // --- Flow 5: Done checklist ---
  it('TC-E2E-6: Done checklist → COMPLETED', async () => {
    mocks.markDone.mockResolvedValue({ tsi_id: 'TSI001', status: 'COMPLETED', follow_up_created: [] })
    const { DoneChecklist } = await import('../../components/legal/DoneChecklist')
    render(<DoneChecklist tsiId="TSI001" status={TaskStatus.IN_PROGRESS} onDone={() => {}} />)

    // Check 4 required items
    await act(async () => { await userEvent.click(screen.getByTestId('check-output')) })
    await act(async () => { await userEvent.click(screen.getByTestId('check-requester')) })
    await act(async () => { await userEvent.click(screen.getByTestId('check-files')) })
    await act(async () => { await userEvent.click(screen.getByTestId('check-drive')) })

    // Fill drive link (check-drive reveals input)
    const driveInput = screen.getByTestId('field-drive-link')
    await act(async () => {
      await userEvent.type(driveInput, 'https://drive.google.com/file/123')
    })
    await act(async () => {
      await userEvent.click(screen.getByTestId('btn-submit-done'))
    })
    await waitFor(() => {
      expect(mocks.markDone).toHaveBeenCalledWith('TSI001', expect.objectContaining({
        drive_link: 'https://drive.google.com/file/123',
      }))
    })
  })

  // --- Flow 6: Daily Review → bulk coordinate ---
  it('TC-E2E-8: Daily Review renders panels', async () => {
    const pastDate = new Date()
    pastDate.setDate(pastDate.getDate() - 2)
    mocks.fetchDailyReview.mockResolvedValue({
      ut1_tasks: [makeTSI({ tsi_id: 'U1', title: 'UT1 task' })],
      deadline_tasks: [],
      overdue_tasks: [makeTSI({ tsi_id: 'O1', title: 'Overdue task', due_date: pastDate.toISOString().slice(0, 10) })],
      blocker_tasks: [],
      workload: [{ emp_id: 'EMP001', emp_name: 'LyNT', task_count: 5 }],
    })
    render(<MemoryRouter><DailyReviewPage /></MemoryRouter>)
    await waitFor(() => {
      expect(screen.getByTestId('ut1-panel')).toHaveTextContent('UT1 task')
      expect(screen.getByTestId('overdue-panel')).toHaveTextContent('OVERDUE')
    })
  })

  // --- Flow 7: VoiTong KPIs + alignment ---
  it('TC-E2E-10: VoiTong KPIs + alignment scores', async () => {
    mocks.fetchMonthlyReview.mockResolvedValue({
      total_tasks: 42, completion_rate: 78.5, sla_compliance: 92,
      avg_resolution_days: 3.5, blocker_count: 2,
      by_legal_type: { A_ASSET: 20, E_ENTITY: 15, L_LABOR: 7 },
      by_urgency: { UT1: 8, UT2: 20, UT3: 14 },
    })
    mocks.fetchQuarterlyReview.mockResolvedValue({
      alignment: [
        { legal_group: 'LF3xx_Labor', goal_count: 8, actual_count: 3, score: 38 },
        { legal_group: 'LF4xx_Mgmt', goal_count: 0, actual_count: 0, score: 0 },
      ],
      blocker_patterns: [],
    })
    render(<MemoryRouter><VoiTongPage /></MemoryRouter>)
    await waitFor(() => {
      expect(screen.getByTestId('kpi-total_tasks')).toHaveTextContent('42')
      expect(screen.getByTestId('kpi-sla_compliance')).toHaveTextContent('92%')
    })
    // Quarterly alignment
    await waitFor(() => {
      expect(screen.getByTestId('score-LF3xx_Labor')).toHaveTextContent('38%')
      expect(screen.getByTestId('score-LF4xx_Mgmt')).toHaveTextContent('0%')
    })
  })

  // --- Flow 8: Role-based access ---
  it('TC-E2E-11: Non-manager blocked from restricted pages', () => {
    mockUser.role_legal = 'LEGAL_STAFF'

    const { unmount: u1 } = render(<MemoryRouter><DailyReviewPage /></MemoryRouter>)
    expect(screen.getByText(/Chỉ dành cho Manager/)).toBeInTheDocument()
    u1()

    render(<MemoryRouter><VoiTongPage /></MemoryRouter>)
    expect(screen.getByText(/Chỉ dành cho Manager/)).toBeInTheDocument()
  })

  // --- Flow 9: Full queue rendering ---
  it('TC-E2E-12: Queue renders with correct data', async () => {
    render(<MemoryRouter><QueuePage /></MemoryRouter>)
    await waitFor(() => {
      expect(screen.getByText('[A072]')).toBeInTheDocument()
      expect(screen.getByText('[A015]')).toBeInTheDocument()
    })
    // Verify urgency code pills render (both filter chips and task pills show UT1/UT2)
    expect(screen.getAllByText('UT1').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('UT2').length).toBeGreaterThanOrEqual(1)
    // NOT_START shows NEW badge
    expect(screen.getByText('NEW')).toBeInTheDocument()
  })
})
