import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { VoiTongPage } from '../../../pages/legal/VoiTongPage'
import type { MonthlyReviewResponse } from '../../../types/lf410'

vi.mock('../../../api/legalApi', () => ({
  fetchMonthlyReview: vi.fn(),
  fetchQuarterlyReview: vi.fn().mockResolvedValue({ alignment: [], blocker_patterns: [] }),
}))

const mockUser = { emp_code: 'EMP001', emp_name: 'LyNT', role: 'admin', role_legal: 'LEGAL_MANAGER' }
vi.mock('../../../stores/auth.store', () => ({
  useAuthStore: () => ({ user: mockUser }),
}))

import { fetchMonthlyReview } from '../../../api/legalApi'
const mockFetchMonthly = vi.mocked(fetchMonthlyReview)

const mockMonthly: MonthlyReviewResponse = {
  total_tasks: 42,
  completion_rate: 78.5,
  sla_compliance: 92,
  avg_resolution_days: 3.5,
  blocker_count: 2,
  by_legal_type: { A_ASSET: 20, E_ENTITY: 15, L_LABOR: 7 },
  by_urgency: { UT1: 8, UT2: 20, UT3: 14 },
}

describe('VoiTongPage — Step 20 (Monthly KPI)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockFetchMonthly.mockResolvedValue(mockMonthly)
    mockUser.role_legal = 'LEGAL_MANAGER'
  })

  function renderPage() {
    return render(
      <MemoryRouter>
        <VoiTongPage />
      </MemoryRouter>
    )
  }

  it('TC-20.1: Manager-only', () => {
    mockUser.role_legal = 'LEGAL_STAFF'
    renderPage()
    expect(screen.getByText(/Chỉ dành cho Manager/)).toBeInTheDocument()
  })

  it('TC-20.2: Month selector defaults current', async () => {
    renderPage()
    const selector = await screen.findByTestId('month-selector')
    const now = new Date()
    const expected = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    expect((selector as HTMLInputElement).value).toBe(expected)
  })

  it('TC-20.3: Layout 4+3 cards (AP TC-19.12)', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('kpi-total_tasks')).toBeInTheDocument()
    })
    // Row 1: 4 hero
    expect(screen.getByTestId('kpi-total_tasks')).toBeInTheDocument()
    expect(screen.getByTestId('kpi-completion_rate')).toBeInTheDocument()
    expect(screen.getByTestId('kpi-sla_compliance')).toBeInTheDocument()
    expect(screen.getByTestId('kpi-avg_resolution')).toBeInTheDocument()
    // Row 2: 3 breakdown
    expect(screen.getByTestId('kpi-blockers')).toBeInTheDocument()
    expect(screen.getByTestId('kpi-by_legal_type')).toBeInTheDocument()
    expect(screen.getByTestId('kpi-by_urgency')).toBeInTheDocument()
  })

  it('TC-20.4: SLA green ≥90%', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('kpi-sla_compliance')).toBeInTheDocument()
    })
    expect(screen.getByTestId('kpi-sla_compliance').className).toMatch(/green/)
  })

  it('TC-20.5: SLA yellow 70–89%', async () => {
    mockFetchMonthly.mockResolvedValue({ ...mockMonthly, sla_compliance: 75 })
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('kpi-sla_compliance')).toBeInTheDocument()
    })
    expect(screen.getByTestId('kpi-sla_compliance').className).toMatch(/yellow/)
  })

  it('TC-20.6: SLA red <70%', async () => {
    mockFetchMonthly.mockResolvedValue({ ...mockMonthly, sla_compliance: 55 })
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('kpi-sla_compliance')).toBeInTheDocument()
    })
    expect(screen.getByTestId('kpi-sla_compliance').className).toMatch(/red/)
  })

  it('TC-20.7: Blockers red > 0', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('kpi-blockers')).toBeInTheDocument()
    })
    expect(screen.getByTestId('kpi-blockers').className).toMatch(/red/)
  })

  it('TC-20.8: Card 4 "{days} ngày" (AP TC-19.9)', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('kpi-avg_resolution')).toBeInTheDocument()
    })
    expect(screen.getByTestId('kpi-avg_resolution')).toHaveTextContent('3.5 ngày')
  })

  it('TC-20.9: Card 6 legal type breakdown (AP TC-19.10)', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('kpi-by_legal_type')).toBeInTheDocument()
    })
    const card = screen.getByTestId('kpi-by_legal_type')
    expect(card).toHaveTextContent('A: 20')
    expect(card).toHaveTextContent('E: 15')
    expect(card).toHaveTextContent('L: 7')
  })

  it('TC-20.10: Card 7 urgency breakdown (AP TC-19.11)', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('kpi-by_urgency')).toBeInTheDocument()
    })
    const card = screen.getByTestId('kpi-by_urgency')
    expect(card).toHaveTextContent('UT1: 8')
    expect(card).toHaveTextContent('UT2: 20')
    expect(card).toHaveTextContent('UT3: 14')
  })

  it('TC-20.11: Month change re-fetches', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('kpi-total_tasks')).toBeInTheDocument()
    })
    expect(mockFetchMonthly).toHaveBeenCalledTimes(1)
    const selector = screen.getByTestId('month-selector')
    await act(async () => {
      await userEvent.clear(selector)
      await userEvent.type(selector, '2026-03')
    })
    await waitFor(() => {
      expect(mockFetchMonthly).toHaveBeenCalledWith('2026-03')
    })
  })
})
