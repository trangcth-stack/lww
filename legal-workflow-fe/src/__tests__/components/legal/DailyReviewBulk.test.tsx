import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { WorkloadChart } from '../../../components/legal/daily/WorkloadChart'
import { BulkActionsBar } from '../../../components/legal/daily/BulkActionsBar'
import { CoordinateDialog } from '../../../components/legal/daily/CoordinateDialog'

vi.mock('../../../api/legalApi', () => ({
  coordinateAction: vi.fn(),
  fetchEmployees: vi.fn().mockResolvedValue([
    { emp_id: 'EMP001', emp_code: 'EMP001', emp_name: 'LyNT', role: 'admin' },
    { emp_id: 'EMP002', emp_code: 'EMP002', emp_name: 'TrangCTH', role: 'staff' },
  ]),
}))

// Mock recharts — just render children
vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: any) => <div data-testid="responsive-container">{children}</div>,
  BarChart: ({ children, data }: any) => <div data-testid="bar-chart" data-count={data?.length}>{children}</div>,
  Bar: ({ dataKey }: any) => <div data-testid={`bar-${dataKey}`} />,
  XAxis: ({ dataKey }: any) => <div data-testid={`xaxis-${dataKey}`} />,
  YAxis: () => <div data-testid="yaxis" />,
  Tooltip: () => <div />,
  CartesianGrid: () => <div />,
}))

import { coordinateAction } from '../../../api/legalApi'
const mockCoordinateAction = vi.mocked(coordinateAction)

const mockWorkload = [
  { emp_id: 'EMP001', emp_name: 'LyNT', task_count: 8 },
  { emp_id: 'EMP002', emp_name: 'TrangCTH', task_count: 5 },
  { emp_id: 'EMP003', emp_name: 'LinhDK', task_count: 3 },
  { emp_id: 'EMP004', emp_name: 'LinhNK', task_count: 2 },
  { emp_id: 'EMP005', emp_name: 'LinhLNP', task_count: 1 },
]

describe('WorkloadChart — Step 17', () => {
  it('TC-17.1: Chart renders with workload data', () => {
    render(<WorkloadChart workload={mockWorkload} />)
    const chart = screen.getByTestId('bar-chart')
    expect(chart).toBeInTheDocument()
    expect(chart.getAttribute('data-count')).toBe('5')
  })

  it('TC-17.2: Correct axes', () => {
    render(<WorkloadChart workload={mockWorkload} />)
    expect(screen.getByTestId('xaxis-task_count')).toBeInTheDocument()
    expect(screen.getByTestId('yaxis')).toBeInTheDocument()
  })
})

describe('BulkActionsBar — Step 17', () => {
  it('TC-17.3: Bar hidden when 0 selected', () => {
    render(<BulkActionsBar selectedIds={[]} onAction={() => {}} />)
    expect(screen.queryByTestId('bulk-actions-bar')).not.toBeInTheDocument()
  })

  it('TC-17.4: Bar visible ≥1 selected', () => {
    render(<BulkActionsBar selectedIds={['TSI001']} onAction={() => {}} />)
    expect(screen.getByTestId('bulk-actions-bar')).toBeInTheDocument()
  })

  it('TC-17.5: 4 action buttons', () => {
    render(<BulkActionsBar selectedIds={['TSI001']} onAction={() => {}} />)
    expect(screen.getByTestId('action-CHANGE_PIC')).toBeInTheDocument()
    expect(screen.getByTestId('action-ADD_SUPPORTER')).toBeInTheDocument()
    expect(screen.getByTestId('action-EXTEND_DEADLINE')).toBeInTheDocument()
    expect(screen.getByTestId('action-ESCALATE_BOD')).toBeInTheDocument()
  })
})

describe('CoordinateDialog — Step 17', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('TC-17.6: CHANGE_PIC → EMP dropdown', async () => {
    render(
      <CoordinateDialog
        actionType="CHANGE_PIC"
        selectedIds={['TSI001']}
        onClose={() => {}}
        onSuccess={() => {}}
      />
    )
    await waitFor(() => {
      expect(screen.getByTestId('pic-dropdown')).toBeInTheDocument()
    })
  })

  it('TC-17.7: EXTEND_DEADLINE requires reason', async () => {
    render(
      <CoordinateDialog
        actionType="EXTEND_DEADLINE"
        selectedIds={['TSI001']}
        onClose={() => {}}
        onSuccess={() => {}}
      />
    )
    expect(screen.getByTestId('extend-reason')).toBeInTheDocument()
    expect(screen.getByTestId('new-deadline')).toBeInTheDocument()
    // Submit should be disabled when reason is empty
    expect(screen.getByTestId('btn-confirm-action')).toBeDisabled()
  })

  it('TC-17.8: ESCALATE_BOD min 10 chars', async () => {
    render(
      <CoordinateDialog
        actionType="ESCALATE_BOD"
        selectedIds={['TSI001']}
        onClose={() => {}}
        onSuccess={() => {}}
      />
    )
    const textarea = screen.getByTestId('escalation-reason')
    expect(textarea).toBeInTheDocument()
    // Type < 10 chars → disabled
    await act(async () => {
      await userEvent.type(textarea, 'short')
    })
    expect(screen.getByTestId('btn-confirm-action')).toBeDisabled()
    // Type ≥ 10 chars → enabled
    await act(async () => {
      await userEvent.clear(textarea)
      await userEvent.type(textarea, 'Lý do đủ dài để gửi lên')
    })
    expect(screen.getByTestId('btn-confirm-action')).not.toBeDisabled()
  })

  it('TC-17.9: 3 selected → 3 sequential calls', async () => {
    mockCoordinateAction.mockResolvedValue({ success_count: 3, failure_count: 0 })
    const onSuccess = vi.fn()
    render(
      <CoordinateDialog
        actionType="CHANGE_PIC"
        selectedIds={['TSI001', 'TSI002', 'TSI003']}
        onClose={() => {}}
        onSuccess={onSuccess}
      />
    )
    // Select a PIC
    await waitFor(() => {
      expect(screen.getByTestId('pic-dropdown')).toBeInTheDocument()
    })
    await act(async () => {
      await userEvent.selectOptions(screen.getByTestId('pic-dropdown'), 'EMP001')
    })
    await act(async () => {
      await userEvent.click(screen.getByTestId('btn-confirm-action'))
    })
    await waitFor(() => {
      expect(mockCoordinateAction).toHaveBeenCalledWith(
        expect.objectContaining({
          tsi_ids: ['TSI001', 'TSI002', 'TSI003'],
          action_type: 'CHANGE_PIC',
          new_pic_id: 'EMP001',
        })
      )
    })
  })

  it('TC-17.10: Partial failure message', async () => {
    mockCoordinateAction.mockResolvedValue({
      success_count: 2,
      failure_count: 1,
      errors: [{ tsi_id: 'TSI003', error: 'Not found' }],
    })
    render(
      <CoordinateDialog
        actionType="CHANGE_PIC"
        selectedIds={['TSI001', 'TSI002', 'TSI003']}
        onClose={() => {}}
        onSuccess={() => {}}
      />
    )
    await waitFor(() => {
      expect(screen.getByTestId('pic-dropdown')).toBeInTheDocument()
    })
    await act(async () => {
      await userEvent.selectOptions(screen.getByTestId('pic-dropdown'), 'EMP001')
    })
    await act(async () => {
      await userEvent.click(screen.getByTestId('btn-confirm-action'))
    })
    await waitFor(() => {
      expect(screen.getByText(/1 thất bại/)).toBeInTheDocument()
    })
  })
})
