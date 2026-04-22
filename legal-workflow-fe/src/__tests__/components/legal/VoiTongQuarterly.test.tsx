import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QuarterlyAlignmentPanel } from '../../../components/legal/voitong/QuarterlyAlignmentPanel'
import { BlockerPatternsPanel } from '../../../components/legal/voitong/BlockerPatternsPanel'
import { VoiTongPage } from '../../../pages/legal/VoiTongPage'

vi.mock('../../../api/legalApi', () => ({
  fetchMonthlyReview: vi.fn().mockResolvedValue({
    total_tasks: 10, completion_rate: 80, sla_compliance: 90,
    avg_resolution_days: 2, blocker_count: 0,
    by_legal_type: { A_ASSET: 5, E_ENTITY: 3, L_LABOR: 2 },
    by_urgency: { UT1: 3, UT2: 4, UT3: 3 },
  }),
  fetchQuarterlyReview: vi.fn(),
}))

const mockUser = { emp_code: 'EMP001', emp_name: 'LyNT', role: 'admin', role_legal: 'LEGAL_MANAGER' }
vi.mock('../../../stores/auth.store', () => ({
  useAuthStore: () => ({ user: mockUser }),
}))

import { fetchQuarterlyReview } from '../../../api/legalApi'
const mockFetchQuarterly = vi.mocked(fetchQuarterlyReview)

const mockAlignment = [
  { legal_group: 'LF1xx_PN', goal_count: 10, actual_count: 8, score: 80 },
  { legal_group: 'LF2xx_Asset', goal_count: 15, actual_count: 15, score: 100 },
  { legal_group: 'LF3xx_Labor', goal_count: 8, actual_count: 3, score: 38 },
  { legal_group: 'LF4xx_Mgmt', goal_count: 0, actual_count: 0, score: 0 },
]

const mockPatterns = [
  { pattern: 'Chờ đối tác phản hồi', count: 5, suggestion: 'Thiết lập SLA với đối tác' },
  { pattern: 'Thiếu tài liệu', count: 3, suggestion: 'Chuẩn bị checklist trước' },
  { pattern: 'Hệ thống lỗi', count: 1 },
]

describe('QuarterlyAlignmentPanel — Step 21', () => {
  it('TC-21.1: 4 legal groups in table', () => {
    render(<QuarterlyAlignmentPanel alignment={mockAlignment} />)
    expect(screen.getByTestId('alignment-row-LF1xx_PN')).toBeInTheDocument()
    expect(screen.getByTestId('alignment-row-LF2xx_Asset')).toBeInTheDocument()
    expect(screen.getByTestId('alignment-row-LF3xx_Labor')).toBeInTheDocument()
    expect(screen.getByTestId('alignment-row-LF4xx_Mgmt')).toBeInTheDocument()
  })

  it('TC-21.2 (AP TC-20.9): goal=10, actual=8 → 80%, green', () => {
    render(<QuarterlyAlignmentPanel alignment={mockAlignment} />)
    const score = screen.getByTestId('score-LF1xx_PN')
    expect(score).toHaveTextContent('80%')
    expect(score.className).toMatch(/green/)
  })

  it('TC-21.3 (AP TC-20.10): goal=15, actual=15 → 100% capped, green', () => {
    render(<QuarterlyAlignmentPanel alignment={mockAlignment} />)
    const score = screen.getByTestId('score-LF2xx_Asset')
    expect(score).toHaveTextContent('100%')
    expect(score.className).toMatch(/green/)
  })

  it('TC-21.4 (AP TC-20.11): goal=0 → 0%, red', () => {
    render(<QuarterlyAlignmentPanel alignment={mockAlignment} />)
    const score = screen.getByTestId('score-LF4xx_Mgmt')
    expect(score).toHaveTextContent('0%')
    expect(score.className).toMatch(/red/)
  })

  it('TC-21.5: Score thresholds correct — 38% red', () => {
    render(<QuarterlyAlignmentPanel alignment={mockAlignment} />)
    const score = screen.getByTestId('score-LF3xx_Labor')
    expect(score).toHaveTextContent('38%')
    expect(score.className).toMatch(/red/)
  })

  it('TC-21.6: Progress bar matches score', () => {
    render(<QuarterlyAlignmentPanel alignment={mockAlignment} />)
    const bar = screen.getByTestId('bar-LF1xx_PN')
    expect(bar.style.width).toBe('80%')
    const bar0 = screen.getByTestId('bar-LF4xx_Mgmt')
    expect(bar0.style.width).toBe('0%')
  })
})

describe('BlockerPatternsPanel — Step 21', () => {
  it('TC-21.7: Blocker items render', () => {
    render(<BlockerPatternsPanel patterns={mockPatterns} />)
    expect(screen.getByText('Chờ đối tác phản hồi')).toBeInTheDocument()
    expect(screen.getByText('Thiếu tài liệu')).toBeInTheDocument()
    expect(screen.getByText('Hệ thống lỗi')).toBeInTheDocument()
  })

  it('TC-21.8: Count ≥ 3 → "Systemic" badge', () => {
    render(<BlockerPatternsPanel patterns={mockPatterns} />)
    // count=5 and count=3 should show "Systemic"
    const pattern0 = screen.getByTestId('pattern-0')
    expect(pattern0).toHaveTextContent('Systemic')
    const pattern1 = screen.getByTestId('pattern-1')
    expect(pattern1).toHaveTextContent('Systemic')
    // count=1 should NOT show Systemic
    const pattern2 = screen.getByTestId('pattern-2')
    expect(pattern2).not.toHaveTextContent('Systemic')
  })

  it('TC-21.9 (AP TC-20.12): 0 items → empty message', () => {
    render(<BlockerPatternsPanel patterns={[]} />)
    expect(screen.getByText(/Không có blocker nào trong quý này/)).toBeInTheDocument()
  })
})

describe('VoiTong Quarter selector — Step 21', () => {
  it('TC-21.10: Quarter selector triggers fetch', async () => {
    mockFetchQuarterly.mockResolvedValue({ alignment: mockAlignment, blocker_patterns: [] })
    render(
      <MemoryRouter>
        <VoiTongPage />
      </MemoryRouter>
    )
    await waitFor(() => {
      expect(screen.getByTestId('quarter-selector')).toBeInTheDocument()
    })
    await act(async () => {
      await userEvent.clear(screen.getByTestId('quarter-selector'))
      await userEvent.type(screen.getByTestId('quarter-selector'), '2026-Q1')
    })
    await waitFor(() => {
      expect(mockFetchQuarterly).toHaveBeenCalledWith('2026-Q1')
    })
  })
})
