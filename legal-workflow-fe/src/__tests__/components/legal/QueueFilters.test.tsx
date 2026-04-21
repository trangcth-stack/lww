import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueueFilters } from '../../../components/legal/QueueFilters'

vi.mock('../../../api/legalApi', () => ({
  fetchEmployees: vi.fn().mockResolvedValue([
    { emp_id: 'EMP001', emp_name: 'LyNT', emp_code: 'EMP001', role: 'ADMIN' },
    { emp_id: 'EMP002', emp_name: 'TrangCTH', emp_code: 'EMP002', role: 'STAFF' },
  ]),
}))

describe('QueueFilters', () => {
  const onFilterChange = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers({ shouldAdvanceTime: true })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  function renderFilters() {
    return render(<QueueFilters onFilterChange={onFilterChange} />)
  }

  it('TC-3.1: Renders 5 dropdowns + 1 search input', async () => {
    renderFilters()
    await waitFor(() => {
      expect(screen.getByTestId('filter-status')).toBeInTheDocument()
      expect(screen.getByTestId('filter-urgency')).toBeInTheDocument()
      expect(screen.getByTestId('filter-complexity')).toBeInTheDocument()
      expect(screen.getByTestId('filter-pic')).toBeInTheDocument()
      expect(screen.getByTestId('filter-legal-type')).toBeInTheDocument()
      expect(screen.getByTestId('filter-search')).toBeInTheDocument()
    })
  })

  it('TC-3.2: Status dropdown has 5 Vietnamese options', async () => {
    renderFilters()
    const select = screen.getByTestId('filter-status')
    const options = select.querySelectorAll('option')
    expect(options).toHaveLength(5)
    expect(options[0]).toHaveTextContent('Tất cả')
    expect(options[1]).toHaveTextContent('Chưa bắt đầu')
    expect(options[2]).toHaveTextContent('Đang xử lý')
    expect(options[3]).toHaveTextContent('Hoàn thành')
    expect(options[4]).toHaveTextContent('Đã hủy')
  })

  it('TC-3.3: Legal Type dropdown has 4 Vietnamese options', async () => {
    renderFilters()
    const select = screen.getByTestId('filter-legal-type')
    const options = select.querySelectorAll('option')
    expect(options).toHaveLength(4)
    expect(options[0]).toHaveTextContent('Tất cả')
    expect(options[1]).toHaveTextContent('Tài sản (A)')
    expect(options[2]).toHaveTextContent('Pháp nhân (E)')
    expect(options[3]).toHaveTextContent('Lao động (L)')
  })

  it('TC-3.4: PIC dropdown fetches from /api/emp/', async () => {
    renderFilters()
    await waitFor(() => {
      const select = screen.getByTestId('filter-pic')
      expect(select).toHaveTextContent('LyNT')
      expect(select).toHaveTextContent('TrangCTH')
    })
  })

  it('TC-3.5: PIC dropdown empty state', async () => {
    const { fetchEmployees } = await import('../../../api/legalApi')
    vi.mocked(fetchEmployees).mockResolvedValueOnce([])
    renderFilters()
    await waitFor(() => {
      const select = screen.getByTestId('filter-pic')
      const options = select.querySelectorAll('option')
      // "Tất cả" + "Không có nhân sự"
      const texts = Array.from(options).map(o => o.textContent)
      expect(texts.some(t => t?.includes('Không có nhân sự'))).toBe(true)
    })
  })

  it('TC-3.6: Search placeholder "Tìm theo mã, tiêu đề..."', () => {
    renderFilters()
    expect(screen.getByPlaceholderText('Tìm theo mã, tiêu đề...')).toBeInTheDocument()
  })

  it('TC-3.7: Search debounces at 300ms', async () => {
    renderFilters()
    const input = screen.getByTestId('filter-search')
    await act(async () => {
      await userEvent.type(input, 'test', { delay: 10 })
    })
    // Not called yet
    expect(onFilterChange).not.toHaveBeenCalledWith(expect.objectContaining({ search: 'test' }))
    // Advance past debounce
    await act(async () => {
      vi.advanceTimersByTime(350)
    })
    expect(onFilterChange).toHaveBeenCalled()
  })

  it('TC-3.8: All filters default to "ALL" / "Tất cả"', () => {
    renderFilters()
    expect(screen.getByTestId('filter-status')).toHaveValue('ALL')
    expect(screen.getByTestId('filter-urgency')).toHaveValue('ALL')
    expect(screen.getByTestId('filter-complexity')).toHaveValue('ALL')
    expect(screen.getByTestId('filter-legal-type')).toHaveValue('ALL')
  })

  it('TC-3.9: Combined filters produce correct query', async () => {
    renderFilters()
    const statusSelect = screen.getByTestId('filter-status')
    await act(async () => {
      await userEvent.selectOptions(statusSelect, 'IN_PROGRESS')
    })
    expect(onFilterChange).toHaveBeenCalledWith(expect.objectContaining({ status: 'IN_PROGRESS' }))
  })

  it('TC-3.10: "ALL" values excluded from filter params', async () => {
    renderFilters()
    // Default state — all are ALL, so params should have no filter keys
    // Trigger by changing one filter
    const urgencySelect = screen.getByTestId('filter-urgency')
    await act(async () => {
      await userEvent.selectOptions(urgencySelect, 'UT1')
    })
    const lastCall = onFilterChange.mock.calls[onFilterChange.mock.calls.length - 1][0]
    expect(lastCall.urgency).toBe('UT1')
    expect(lastCall.status).toBeUndefined()
  })

  it('TC-3.11: Resetting one filter does not affect others', async () => {
    renderFilters()
    const statusSelect = screen.getByTestId('filter-status')
    const urgencySelect = screen.getByTestId('filter-urgency')
    await act(async () => {
      await userEvent.selectOptions(statusSelect, 'IN_PROGRESS')
      await userEvent.selectOptions(urgencySelect, 'UT1')
    })
    // Now reset status to ALL
    await act(async () => {
      await userEvent.selectOptions(statusSelect, 'ALL')
    })
    const lastCall = onFilterChange.mock.calls[onFilterChange.mock.calls.length - 1][0]
    expect(lastCall.urgency).toBe('UT1')
    expect(lastCall.status).toBeUndefined()
  })
})
