import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueuePage } from '../../../pages/legal/QueuePage'
import { TaskStatus, UrgencyLevel, ComplexityLevel, LegalType, RequestChannel } from '../../../types/lf410'
import type { TSIExtended } from '../../../types/lf410'

vi.mock('../../../api/legalApi', () => ({
  fetchTasks: vi.fn(),
  fetchEmployees: vi.fn().mockResolvedValue([]),
  ingestTask: vi.fn(),
  fetchTST: vi.fn().mockResolvedValue([]),
  submitAssignment: vi.fn(),
  markDone: vi.fn(),
}))

import { fetchTasks } from '../../../api/legalApi'
const mockFetchTasks = vi.mocked(fetchTasks)

const pastDate = new Date()
pastDate.setDate(pastDate.getDate() - 2)

const mockTasks: TSIExtended[] = [
  {
    tsi_id: 'TSI001', title: 'Task UT1', tst_id: 'TST001',
    status: TaskStatus.IN_PROGRESS,
    created_at: '2026-04-15T00:00:00Z', updated_at: '2026-04-15T00:00:00Z',
    urgency_level: UrgencyLevel.UT1, complexity_level: ComplexityLevel.L1,
    legal_type: LegalType.A_ASSET, request_channel: RequestChannel.EMAIL,
    task_code_display: '[A072]', pic_name: 'LyNT',
    due_date: pastDate.toISOString().slice(0, 10), // overdue
  },
  {
    tsi_id: 'TSI002', title: 'Task UT3', tst_id: 'TST002',
    status: TaskStatus.NOT_START,
    created_at: '2026-04-10T00:00:00Z', updated_at: '2026-04-10T00:00:00Z',
    urgency_level: UrgencyLevel.UT3, complexity_level: ComplexityLevel.L4,
    legal_type: LegalType.E_ENTITY, request_channel: RequestChannel.DISCORD,
    task_code_display: '[A015]', pic_name: 'TrangCTH', due_date: '2026-12-31',
  },
]

describe('QueueTable Badge Integration — Step 13', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockFetchTasks.mockResolvedValue(mockTasks)
  })

  function renderQueue() {
    return render(
      <MemoryRouter initialEntries={['/legal/queue']}>
        <QueuePage />
      </MemoryRouter>
    )
  }

  it('TC-13.1: UT column renders UrgencyBadge', async () => {
    renderQueue()
    await waitFor(() => {
      expect(screen.getByText('Khẩn')).toBeInTheDocument()
    })
  })

  it('TC-13.2: DDL column renders DateCountdown', async () => {
    renderQueue()
    await waitFor(() => {
      expect(screen.getByText('OVERDUE')).toBeInTheDocument()
    })
  })

  it('TC-13.3: UT1 → red "Khẩn" badge', async () => {
    renderQueue()
    await waitFor(() => {
      const badge = screen.getByText('Khẩn')
      expect(badge.className).toMatch(/red/)
    })
  })

  it('TC-13.4: Overdue → "OVERDUE" badge', async () => {
    renderQueue()
    await waitFor(() => {
      expect(screen.getByText('OVERDUE')).toBeInTheDocument()
    })
  })

  it('TC-13.5: Row click opens drawer with correct task', async () => {
    renderQueue()
    await waitFor(() => {
      expect(screen.getByText('[A072]')).toBeInTheDocument()
    })
    await act(async () => {
      await userEvent.click(screen.getByTestId('task-row-TSI001'))
    })
    expect(screen.getByTestId('task-detail-drawer')).toBeInTheDocument()
    expect(screen.getByTestId('drawer-title')).toHaveTextContent('Task UT1')
  })

  it('TC-13.6: Drawer shows task detail', async () => {
    renderQueue()
    await waitFor(() => expect(screen.getByText('[A072]')).toBeInTheDocument())
    await act(async () => {
      await userEvent.click(screen.getByTestId('task-row-TSI001'))
    })
    expect(screen.getByTestId('drawer-status')).toHaveTextContent('Đang xử lý')
  })

  it('TC-13.7: Close drawer returns to table', async () => {
    renderQueue()
    await waitFor(() => expect(screen.getByText('[A072]')).toBeInTheDocument())
    await act(async () => {
      await userEvent.click(screen.getByTestId('task-row-TSI001'))
    })
    expect(screen.getByTestId('task-detail-drawer')).toBeInTheDocument()
    await act(async () => {
      await userEvent.click(screen.getByTestId('btn-close-drawer'))
    })
    expect(screen.queryByTestId('task-detail-drawer')).not.toBeInTheDocument()
  })
})
