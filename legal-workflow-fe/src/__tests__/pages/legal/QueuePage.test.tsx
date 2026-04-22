import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueuePage } from '../../../pages/legal/QueuePage'
import { TaskStatus, UrgencyLevel, ComplexityLevel, LegalType, RequestChannel } from '../../../types/lf410'
import type { TSIExtended } from '../../../types/lf410'

// Mock the API
vi.mock('../../../api/legalApi', () => ({
  fetchTasks: vi.fn(),
  fetchEmployees: vi.fn().mockResolvedValue([]),
  fetchEvents: vi.fn().mockResolvedValue([]),
  kanbanMove: vi.fn().mockResolvedValue(undefined),
  ingestTask: vi.fn(),
  fetchTST: vi.fn().mockResolvedValue([]),
  submitAssignment: vi.fn(),
  markDone: vi.fn(),
  autoAssign: vi.fn(),
  submitStatusUpdate: vi.fn(),
  escalateTask: vi.fn(),
  updateTask: vi.fn(),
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

  it('TC-2.1: QueuePage renders NOWA200 title', async () => {
    renderQueue()
    await waitFor(() => {
      expect(screen.getByText(/NOWA200/)).toBeInTheDocument()
    })
  })

  it('TC-2.2: QueuePage renders [+ Nhập task mới] button', async () => {
    renderQueue()
    await waitFor(() => {
      expect(screen.getByText('+ Nhập task mới')).toBeInTheDocument()
    })
  })

  it('TC-2.3: QueueTable renders group section headers', async () => {
    renderQueue()
    await waitFor(() => {
      // Component uses grouped card list with section labels
      expect(screen.getByText(/Not Started/i)).toBeInTheDocument()
    })
  })

  it('TC-2.4: task_code_display [A072] renders with brackets', async () => {
    renderQueue()
    await waitFor(() => {
      expect(screen.getByText('[A072]')).toBeInTheDocument()
    })
  })

  it('TC-2.5: Title cell has overflow ellipsis style', async () => {
    renderQueue()
    await waitFor(() => {
      const titleCell = screen.getByTestId('task-title-TSI001')
      expect(titleCell).toBeInTheDocument()
      // CSS ellipsis applied via inline style
      expect((titleCell as HTMLElement).style.overflow).toBe('hidden')
    })
  })

  it('TC-2.6: Type pill renders A_ASSET as "IP" and E_ENTITY as "Entity"', async () => {
    renderQueue()
    await waitFor(() => {
      expect(screen.getByText('IP')).toBeInTheDocument()
      // 'Entity' appears in both QueueFilters chip and QueueTable pill
      expect(screen.getAllByText('Entity').length).toBeGreaterThanOrEqual(1)
    })
  })

  it('TC-2.7: DDL shows DateCountdown when due_date set', async () => {
    renderQueue()
    await waitFor(() => {
      // TSI001 has due_date → DateCountdown inside task-ddl
      const ddl = screen.getByTestId('task-ddl-TSI001')
      expect(ddl.querySelector('[data-testid="date-countdown"]')).toBeInTheDocument()
      // TSI002 has null due_date → no date-countdown rendered (span not in DOM)
      expect(screen.queryByTestId('task-ddl-TSI002')).not.toBeInTheDocument()
    })
  })

  it('TC-2.8: NOT_START row shows [NEW] badge', async () => {
    renderQueue()
    await waitFor(() => {
      expect(screen.getByTestId('task-row-TSI001')).toHaveTextContent('NEW')
    })
  })

  it('TC-2.9: Loading state shows skeleton', () => {
    mockFetchTasks.mockReturnValue(new Promise(() => {})) // never resolves
    renderQueue()
    // QueuePage shows QueueSkeleton while loading — check any skeleton element
    expect(screen.getByTestId('queue-skeleton')).toBeInTheDocument()
  })

  it('TC-2.10: Empty list shows "Không có task nào"', async () => {
    mockFetchTasks.mockResolvedValue([])
    renderQueue()
    await waitFor(() => {
      expect(screen.getByText('Không có task nào')).toBeInTheDocument()
    })
  })

  it('TC-2.11: PIC name "LyNT" renders in row', async () => {
    renderQueue()
    await waitFor(() => {
      // QueueTable renders pic_name as text in row
      expect(screen.getByTestId('task-row-TSI001')).toHaveTextContent('LyNT')
    })
  })
})
