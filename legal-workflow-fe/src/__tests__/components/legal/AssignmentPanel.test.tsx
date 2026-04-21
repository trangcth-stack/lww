import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AssignmentPanel } from '../../../components/legal/AssignmentPanel'
import { TaskStatus, UrgencyLevel, ComplexityLevel } from '../../../types/lf410'

vi.mock('../../../api/legalApi', () => ({
  submitAssignment: vi.fn(),
  fetchEmployees: vi.fn().mockResolvedValue([
    { emp_id: 'EMP001', emp_name: 'LyNT', emp_code: 'EMP001', role: 'ADMIN' },
    { emp_id: 'EMP002', emp_name: 'TrangCTH', emp_code: 'EMP002', role: 'STAFF' },
  ]),
}))

import { submitAssignment } from '../../../api/legalApi'
const mockSubmit = vi.mocked(submitAssignment)

describe('AssignmentPanel', () => {
  beforeEach(() => vi.clearAllMocks())

  const baseProps = {
    tsiId: 'TSI001',
    status: TaskStatus.NOT_START,
    onAssigned: vi.fn(),
    currentUserRole: 'LEGAL_MANAGER',
  }

  it('TC-7.1: Renders when status = NOT_START', () => {
    render(<AssignmentPanel {...baseProps} />)
    expect(screen.getByTestId('assignment-panel')).toBeInTheDocument()
  })

  it('TC-7.2: Disabled when status ≠ NOT_START', () => {
    render(<AssignmentPanel {...baseProps} status={TaskStatus.IN_PROGRESS} />)
    expect(screen.getByTestId('assignment-panel')).toHaveAttribute('data-disabled', 'true')
  })

  it('TC-7.3: Urgency buttons with correct colors when selected', async () => {
    render(<AssignmentPanel {...baseProps} />)
    await act(async () => {
      await userEvent.click(screen.getByTestId('urgency-UT1'))
    })
    const ut1 = screen.getByTestId('urgency-UT1')
    expect(ut1.className).toMatch(/red/)
  })

  it('TC-7.4: Complexity shows L1=Chaotic through L4=Simple', () => {
    render(<AssignmentPanel {...baseProps} />)
    expect(screen.getByTestId('complexity-L1')).toHaveTextContent('L1')
    expect(screen.getByTestId('complexity-L4')).toHaveTextContent('L4')
  })

  it('TC-7.5: PIC dropdown shows EMP list', async () => {
    render(<AssignmentPanel {...baseProps} />)
    await waitFor(() => {
      const select = screen.getByTestId('assign-pic')
      expect(select).toHaveTextContent('LyNT')
      expect(select).toHaveTextContent('TrangCTH')
    })
  })

  it('TC-7.6: Past dates rejected', async () => {
    render(<AssignmentPanel {...baseProps} />)
    const dateInput = screen.getByTestId('assign-deadline')
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    await act(async () => {
      await userEvent.clear(dateInput)
      await userEvent.type(dateInput, yesterday.toISOString().slice(0, 10))
      await userEvent.tab()
    })
    expect(screen.getByText(/không thể chọn ngày trong quá khứ/i)).toBeInTheDocument()
  })

  it('TC-7.7: [+ Thêm mục] adds B1', async () => {
    render(<AssignmentPanel {...baseProps} />)
    await act(async () => {
      await userEvent.click(screen.getByTestId('btn-add-todo'))
    })
    expect(screen.getByText('B1')).toBeInTheDocument()
  })

  it('TC-7.8: Second add → B2', async () => {
    render(<AssignmentPanel {...baseProps} />)
    await act(async () => {
      await userEvent.click(screen.getByTestId('btn-add-todo'))
      await userEvent.click(screen.getByTestId('btn-add-todo'))
    })
    expect(screen.getByText('B1')).toBeInTheDocument()
    expect(screen.getByText('B2')).toBeInTheDocument()
  })

  it('TC-7.9: Delete B2 from [B1,B2,B3] keeps codes', async () => {
    render(<AssignmentPanel {...baseProps} />)
    await act(async () => {
      await userEvent.click(screen.getByTestId('btn-add-todo'))
      await userEvent.click(screen.getByTestId('btn-add-todo'))
      await userEvent.click(screen.getByTestId('btn-add-todo'))
    })
    expect(screen.getByText('B3')).toBeInTheDocument()
    await act(async () => {
      await userEvent.click(screen.getByTestId('btn-delete-todo-1'))
    })
    // B1 and B3 remain (B2 deleted), codes unchanged
    expect(screen.getByText('B1')).toBeInTheDocument()
    expect(screen.getByText('B3')).toBeInTheDocument()
    expect(screen.queryByText('B2')).not.toBeInTheDocument()
  })

  it('TC-7.10: Payload shape correct', async () => {
    mockSubmit.mockResolvedValue({ tsi_id: 'TSI001', status: 'IN_PROGRESS' })
    render(<AssignmentPanel {...baseProps} />)
    await waitFor(() => expect(screen.getByTestId('assign-pic')).toBeInTheDocument())

    await act(async () => {
      await userEvent.click(screen.getByTestId('urgency-UT1'))
      await userEvent.click(screen.getByTestId('complexity-L2'))
      await userEvent.selectOptions(screen.getByTestId('assign-pic'), 'EMP002')
      await userEvent.type(screen.getByTestId('assign-deadline'), '2026-05-15')
      await userEvent.click(screen.getByTestId('btn-submit-assignment'))
    })

    expect(mockSubmit).toHaveBeenCalledWith('TSI001', expect.objectContaining({
      pic_id: 'EMP002',
      urgency_level: 'UT1',
      complexity_level: 'L2',
      due_date: '2026-05-15',
    }))
  })

  it('TC-7.11: Response confirms IN_PROGRESS', async () => {
    mockSubmit.mockResolvedValue({ tsi_id: 'TSI001', status: 'IN_PROGRESS' })
    render(<AssignmentPanel {...baseProps} />)
    await waitFor(() => expect(screen.getByTestId('assign-pic')).toBeInTheDocument())

    await act(async () => {
      await userEvent.click(screen.getByTestId('urgency-UT1'))
      await userEvent.click(screen.getByTestId('complexity-L2'))
      await userEvent.selectOptions(screen.getByTestId('assign-pic'), 'EMP002')
      await userEvent.type(screen.getByTestId('assign-deadline'), '2026-05-15')
      await userEvent.click(screen.getByTestId('btn-submit-assignment'))
    })

    expect(baseProps.onAssigned).toHaveBeenCalled()
  })

  it('TC-7.12: Empty todo_list valid', async () => {
    mockSubmit.mockResolvedValue({ tsi_id: 'TSI001', status: 'IN_PROGRESS' })
    render(<AssignmentPanel {...baseProps} />)
    await waitFor(() => expect(screen.getByTestId('assign-pic')).toBeInTheDocument())

    await act(async () => {
      await userEvent.click(screen.getByTestId('urgency-UT1'))
      await userEvent.click(screen.getByTestId('complexity-L2'))
      await userEvent.selectOptions(screen.getByTestId('assign-pic'), 'EMP002')
      await userEvent.type(screen.getByTestId('assign-deadline'), '2026-05-15')
      await userEvent.click(screen.getByTestId('btn-submit-assignment'))
    })

    expect(mockSubmit).toHaveBeenCalledWith('TSI001', expect.objectContaining({
      todo_list: [],
    }))
  })

  it('TC-7.13: Submit disabled until PIC + Urgency + Complexity + Deadline filled', () => {
    render(<AssignmentPanel {...baseProps} />)
    expect(screen.getByTestId('btn-submit-assignment')).toBeDisabled()
  })
})
