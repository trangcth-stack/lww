import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueuePage } from '../../../pages/legal/QueuePage'
import { TaskStatus, UrgencyLevel, ComplexityLevel, LegalType, RequestChannel } from '../../../types/lf410'
import type { TSIExtended } from '../../../types/lf410'

// Mock the API
vi.mock('../../../api/legalApi', () => ({
  fetchTasks: vi.fn(),
  fetchEmployees: vi.fn(),
}))

import { fetchTasks } from '../../../api/legalApi'
const mockFetchTasks = vi.mocked(fetchTasks)

const mockTasks: TSIExtended[] = [
  {
    tsi_id: 'TSI001',
    title: 'Đăng ký trademark Apero tại USPTO cho thị trường Mỹ và châu Âu dài hơn 50 ký tự nhé',
    tst_id: 'TST001',
    status: TaskStatus.NOT_START,
    created_at: '2026-04-15T00:00:00Z',
    updated_at: '2026-04-15T00:00:00Z',
    urgency_level: UrgencyLevel.UT1,
    complexity_level: ComplexityLevel.L2,
    legal_type: LegalType.A_ASSET,
    request_channel: RequestChannel.EMAIL,
    task_code_display: '[A072]',
    pic_name: 'LyNT',
    due_date: '2026-04-30',
  },
  {
    tsi_id: 'TSI002',
    title: 'Review hợp đồng NDA',
    tst_id: 'TST002',
    status: TaskStatus.IN_PROGRESS,
    created_at: '2026-04-10T00:00:00Z',
    updated_at: '2026-04-10T00:00:00Z',
    urgency_level: UrgencyLevel.UT2,
    complexity_level: ComplexityLevel.L3,
    legal_type: LegalType.E_ENTITY,
    request_channel: RequestChannel.DISCORD,
    task_code_display: '[A015]',
    pic_name: 'TrangCTH',
    due_date: null,
  },
]

function renderQueue() {
  return render(
    <MemoryRouter initialEntries={['/legal/queue']}>
      <QueuePage />
    </MemoryRouter>
  )
}

describe('QueuePage + QueueTable', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockFetchTasks.mockResolvedValue(mockTasks)
  })

  it('TC-2.1: QueuePage renders title "NOWA200 — QUEUE CHÍNH"', async () => {
    renderQueue()
    await waitFor(() => {
      expect(screen.getByText('NOWA200 — QUEUE CHÍNH')).toBeInTheDocument()
    })
  })

  it('TC-2.2: QueuePage renders [+ Nhập task mới] button', async () => {
    renderQueue()
    await waitFor(() => {
      expect(screen.getByText('+ Nhập task mới')).toBeInTheDocument()
    })
  })

  it('TC-2.3: QueueTable renders 7 column headers', async () => {
    renderQueue()
    await waitFor(() => {
      expect(screen.getByText('Mã')).toBeInTheDocument()
      expect(screen.getByText('Title')).toBeInTheDocument()
      expect(screen.getByText('Type')).toBeInTheDocument()
      expect(screen.getByText('UT')).toBeInTheDocument()
      expect(screen.getByText('L')).toBeInTheDocument()
      expect(screen.getByText('PIC')).toBeInTheDocument()
      expect(screen.getByText('DDL')).toBeInTheDocument()
    })
  })

  it('TC-2.4: task_code_display [A072] renders with brackets', async () => {
    renderQueue()
    await waitFor(() => {
      expect(screen.getByText('[A072]')).toBeInTheDocument()
    })
  })

  it('TC-2.5: Title > 50 chars shows ellipsis (truncated)', async () => {
    renderQueue()
    await waitFor(() => {
      const titleCell = screen.getByTestId('task-title-TSI001')
      expect(titleCell.textContent!.length).toBeLessThanOrEqual(53) // 50 + ...
    })
  })

  it('TC-2.6: Type column: A_ASSET → "A", E_ENTITY → "E"', async () => {
    renderQueue()
    await waitFor(() => {
      expect(screen.getByTestId('task-type-TSI001')).toHaveTextContent('A')
      expect(screen.getByTestId('task-type-TSI002')).toHaveTextContent('E')
    })
  })

  it('TC-2.7: DDL shows DateCountdown; null → "—"', async () => {
    renderQueue()
    await waitFor(() => {
      // DateCountdown renders days remaining (e.g. "15d") or "OVERDUE"
      expect(screen.getByTestId('task-ddl-TSI001').querySelector('[data-testid="date-countdown"]')).toBeInTheDocument()
      expect(screen.getByTestId('task-ddl-TSI002')).toHaveTextContent('—')
    })
  })

  it('TC-2.8: NOT_START row shows [NEW] badge', async () => {
    renderQueue()
    await waitFor(() => {
      expect(screen.getByTestId('task-row-TSI001')).toHaveTextContent('NEW')
    })
  })

  it('TC-2.9: Loading state shows spinner/skeleton', () => {
    mockFetchTasks.mockReturnValue(new Promise(() => {})) // never resolves
    renderQueue()
    expect(screen.getByTestId('queue-loading')).toBeInTheDocument()
  })

  it('TC-2.10: Empty list shows "Không có task nào"', async () => {
    mockFetchTasks.mockResolvedValue([])
    renderQueue()
    await waitFor(() => {
      expect(screen.getByText('Không có task nào')).toBeInTheDocument()
    })
  })

  it('TC-2.11: PIC shows emp_name "LyNT"', async () => {
    renderQueue()
    await waitFor(() => {
      expect(screen.getByTestId('task-pic-TSI001')).toHaveTextContent('LyNT')
    })
  })
})
