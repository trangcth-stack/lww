import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TodoListBreakdown } from '../../../components/legal/TodoListBreakdown'
import type { TodoItem } from '../../../types/lf410'

vi.mock('../../../api/legalApi', () => ({
  updateTask: vi.fn(),
}))

import { updateTask } from '../../../api/legalApi'
const mockUpdateTask = vi.mocked(updateTask)

const mockTodos: TodoItem[] = [
  { code: 'B1', description: 'Soạn hợp đồng', checked: true },
  { code: 'B2', description: 'Review với đối tác', checked: true },
  { code: 'B3', description: 'Gửi bản final', checked: false },
  { code: 'B4', description: 'Ký kết', checked: false },
  { code: 'B5', description: 'Lưu trữ', checked: false },
]

describe('TodoListBreakdown — Step 12 (ENRICHED)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('TC-12.1: Renders items with code + description + checkbox', () => {
    render(<TodoListBreakdown tsiId="TSI001" todoList={mockTodos} userRole="LEGAL_MANAGER" isPic={false} />)
    expect(screen.getByText('B1')).toBeInTheDocument()
    expect(screen.getByText('Soạn hợp đồng')).toBeInTheDocument()
  })

  it('TC-12.2: Progress "2/5" when 2 checked', () => {
    render(<TodoListBreakdown tsiId="TSI001" todoList={mockTodos} userRole="LEGAL_MANAGER" isPic={false} />)
    expect(screen.getByText('2/5')).toBeInTheDocument()
  })

  it('TC-12.3 (ENRICHED): Check calls PUT with full todo_list array', async () => {
    mockUpdateTask.mockResolvedValue({} as any)
    render(<TodoListBreakdown tsiId="TSI001" todoList={mockTodos} userRole="LEGAL_MANAGER" isPic={false} />)
    await act(async () => {
      await userEvent.click(screen.getByTestId('todo-check-2'))
    })
    expect(mockUpdateTask).toHaveBeenCalledWith('TSI001', {
      todo_list: expect.arrayContaining([
        expect.objectContaining({ code: 'B1', checked: true }),
        expect.objectContaining({ code: 'B2', checked: true }),
        expect.objectContaining({ code: 'B3', checked: true }), // toggled
        expect.objectContaining({ code: 'B4', checked: false }),
        expect.objectContaining({ code: 'B5', checked: false }),
      ]),
    })
  })

  it('TC-12.4: PIC can check', () => {
    render(<TodoListBreakdown tsiId="TSI001" todoList={mockTodos} userRole="LEGAL_STAFF" isPic={true} />)
    expect(screen.getByTestId('todo-check-0')).not.toBeDisabled()
  })

  it('TC-12.5: LEGAL_MANAGER can check', () => {
    render(<TodoListBreakdown tsiId="TSI001" todoList={mockTodos} userRole="LEGAL_MANAGER" isPic={false} />)
    expect(screen.getByTestId('todo-check-0')).not.toBeDisabled()
  })

  it('TC-12.6: Non-PIC non-Manager → disabled', () => {
    render(<TodoListBreakdown tsiId="TSI001" todoList={mockTodos} userRole="LEGAL_STAFF" isPic={false} />)
    expect(screen.getByTestId('todo-check-0')).toBeDisabled()
  })

  it('TC-12.7: Optimistic update — progress changes immediately', async () => {
    mockUpdateTask.mockReturnValue(new Promise(() => {})) // never resolves
    render(<TodoListBreakdown tsiId="TSI001" todoList={mockTodos} userRole="LEGAL_MANAGER" isPic={false} />)
    expect(screen.getByText('2/5')).toBeInTheDocument()
    await act(async () => {
      await userEvent.click(screen.getByTestId('todo-check-2'))
    })
    expect(screen.getByText('3/5')).toBeInTheDocument()
  })

  it('TC-12.8: Hidden when no todo_list', () => {
    const { container } = render(<TodoListBreakdown tsiId="TSI001" todoList={null} userRole="LEGAL_MANAGER" isPic={false} />)
    expect(container.innerHTML).toBe('')
  })

  it('TC-12.9: Error rollback', async () => {
    mockUpdateTask.mockRejectedValue(new Error('fail'))
    render(<TodoListBreakdown tsiId="TSI001" todoList={mockTodos} userRole="LEGAL_MANAGER" isPic={false} />)
    await act(async () => {
      await userEvent.click(screen.getByTestId('todo-check-2'))
    })
    // Should rollback to 2/5
    await waitFor(() => {
      expect(screen.getByText('2/5')).toBeInTheDocument()
    })
  })

  it('TC-12.10 (ENRICHED): Request body includes ALL items', async () => {
    mockUpdateTask.mockResolvedValue({} as any)
    render(<TodoListBreakdown tsiId="TSI001" todoList={mockTodos} userRole="LEGAL_MANAGER" isPic={false} />)
    await act(async () => {
      await userEvent.click(screen.getByTestId('todo-check-2'))
    })
    const sentTodoList = mockUpdateTask.mock.calls[0][1].todo_list
    expect(sentTodoList).toHaveLength(5)
  })
})
