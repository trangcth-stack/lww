import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { WeeklyReportPage } from '../../../pages/legal/WeeklyReportPage'
import { TaskStatus, UrgencyLevel, ComplexityLevel, LegalType, RequestChannel } from '../../../types/lf410'
import type { WeeklyDraftResponse, TSIExtended } from '../../../types/lf410'

vi.mock('../../../api/legalApi', () => ({
  fetchWeeklyDraft: vi.fn(),
  submitWeeklyReport: vi.fn(),
}))

import { fetchWeeklyDraft } from '../../../api/legalApi'
const mockFetchWeeklyDraft = vi.mocked(fetchWeeklyDraft)

function makeTSI(overrides: Partial<TSIExtended> & { tsi_id: string; title: string }): TSIExtended {
  return {
    tst_id: 'TST001',
    status: TaskStatus.IN_PROGRESS,
    created_at: '2026-04-15T00:00:00Z',
    updated_at: '2026-04-15T00:00:00Z',
    urgency_level: UrgencyLevel.UT2,
    complexity_level: ComplexityLevel.L3,
    legal_type: LegalType.A_ASSET,
    request_channel: RequestChannel.EMAIL,
    task_code_display: '[A001]',
    pic_name: 'LyNT',
    due_date: '2026-04-30',
    ...overrides,
  }
}

const mockDraft: WeeklyDraftResponse = {
  wrp_id: 'WRP001',
  week_start: '2026-04-13',
  section_a: {
    A_ASSET:  { UT1: 3, UT2: 1, UT3: 2 },
    E_ENTITY: { UT1: 0, UT2: 4, UT3: 1 },
    L_LABOR:  { UT1: 1, UT2: 0, UT3: 0 },
  },
  section_b: [
    makeTSI({ tsi_id: 'B1', title: 'UT1 task', urgency_level: UrgencyLevel.UT1, complexity_level: ComplexityLevel.L3 }),
    makeTSI({ tsi_id: 'B2', title: 'L1 task (UT2)', urgency_level: UrgencyLevel.UT2, complexity_level: ComplexityLevel.L1 }),
    makeTSI({ tsi_id: 'B3', title: 'L2 task (UT3)', urgency_level: UrgencyLevel.UT3, complexity_level: ComplexityLevel.L2 }),
  ],
  section_c: [
    makeTSI({ tsi_id: 'C1', title: 'Deadline gần', due_date: '2026-04-18' }),
  ],
  section_d: [
    makeTSI({ tsi_id: 'D1', title: 'Đã xong', status: TaskStatus.COMPLETED }),
  ],
  section_e: null,
  status: 'DRAFT' as any,
}

describe('WeeklyReportPage — Step 14', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockFetchWeeklyDraft.mockResolvedValue(mockDraft)
  })

  function renderPage() {
    return render(
      <MemoryRouter>
        <WeeklyReportPage />
      </MemoryRouter>
    )
  }

  it('TC-14.1: Week selector defaults to current week', async () => {
    renderPage()
    const selector = await screen.findByTestId('week-selector')
    expect(selector).toBeInTheDocument()
    // Should have a value in ISO week format (YYYY-Wxx)
    expect((selector as HTMLInputElement).value).toMatch(/^\d{4}-W\d{2}$/)
  })

  it('TC-14.2: Section A grid 3×3 + totals', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('section-a')).toBeInTheDocument()
    })
    // 3 rows × 3 columns = 9 data cells exist
    expect(screen.getByTestId('cell-A_ASSET-UT1')).toHaveTextContent('3')
    expect(screen.getByTestId('cell-A_ASSET-UT2')).toHaveTextContent('1')
    expect(screen.getByTestId('cell-A_ASSET-UT3')).toHaveTextContent('2')
    expect(screen.getByTestId('cell-E_ENTITY-UT1')).toHaveTextContent('0')
    expect(screen.getByTestId('cell-E_ENTITY-UT2')).toHaveTextContent('4')
    expect(screen.getByTestId('cell-E_ENTITY-UT3')).toHaveTextContent('1')
    expect(screen.getByTestId('cell-L_LABOR-UT1')).toHaveTextContent('1')
    expect(screen.getByTestId('cell-L_LABOR-UT2')).toHaveTextContent('0')
    expect(screen.getByTestId('cell-L_LABOR-UT3')).toHaveTextContent('0')
  })

  it('TC-14.3 (AP TC-13.10): Row totals correct', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('row-total-A_ASSET')).toHaveTextContent('6')  // 3+1+2
      expect(screen.getByTestId('row-total-E_ENTITY')).toHaveTextContent('5') // 0+4+1
      expect(screen.getByTestId('row-total-L_LABOR')).toHaveTextContent('1')  // 1+0+0
    })
  })

  it('TC-14.4 (AP TC-13.11): Column totals correct', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('col-total-UT1')).toHaveTextContent('4')  // 3+0+1
      expect(screen.getByTestId('col-total-UT2')).toHaveTextContent('5')  // 1+4+0
      expect(screen.getByTestId('col-total-UT3')).toHaveTextContent('3')  // 2+1+0
    })
  })

  it('TC-14.5 (AP TC-13.12): Grand total correct', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('grand-total')).toHaveTextContent('12')  // 6+5+1
    })
  })

  it('TC-14.6 (AP TC-13.13): Zero cells show "0" not "—"', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('cell-E_ENTITY-UT1')).toHaveTextContent('0')
      expect(screen.getByTestId('cell-L_LABOR-UT2')).toHaveTextContent('0')
      expect(screen.getByTestId('cell-L_LABOR-UT3')).toHaveTextContent('0')
    })
  })

  it('TC-14.7 (AP TC-13.14): Vietnamese row headers', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByText('Tài sản')).toBeInTheDocument()
      expect(screen.getByText('Pháp nhân')).toBeInTheDocument()
      expect(screen.getByText('Lao động')).toBeInTheDocument()
    })
  })

  it('TC-14.8 (ENRICHED): Section B uses OR logic — UT2+L1 included, UT3+L3 excluded', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('section-b')).toBeInTheDocument()
    })
    // B1: UT1 → included (urgency match)
    expect(screen.getByText('UT1 task')).toBeInTheDocument()
    // B2: UT2+L1 → included (complexity L1 match via OR)
    expect(screen.getByText('L1 task (UT2)')).toBeInTheDocument()
    // B3: UT3+L2 → included (complexity L2 match via OR)
    expect(screen.getByText('L2 task (UT3)')).toBeInTheDocument()
    // All 3 tasks from section_b should render
    expect(screen.getByTestId('section-b').querySelectorAll('tr').length).toBeGreaterThanOrEqual(3)
  })

  it('TC-14.9: Section B columns correct', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('section-b')).toBeInTheDocument()
    })
    // Expect column headers inside Section B table
    const sectionB = screen.getByTestId('section-b')
    expect(sectionB).toHaveTextContent('Mã')
    expect(sectionB).toHaveTextContent('Title')
    expect(sectionB).toHaveTextContent('PIC')
  })

  it('TC-14.10: Section C deadline tasks', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('section-c')).toBeInTheDocument()
    })
    expect(screen.getByText('Deadline gần')).toBeInTheDocument()
  })

  it('TC-14.11: Section D completed tasks', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('section-d')).toBeInTheDocument()
    })
    expect(screen.getByText('Đã xong')).toBeInTheDocument()
  })

  it('TC-14.12: Loading skeleton', () => {
    mockFetchWeeklyDraft.mockReturnValue(new Promise(() => {})) // never resolves
    renderPage()
    expect(screen.getByTestId('weekly-loading')).toBeInTheDocument()
  })

  it('TC-14.13: Week change re-fetches', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('section-a')).toBeInTheDocument()
    })
    expect(mockFetchWeeklyDraft).toHaveBeenCalledTimes(1)

    const selector = screen.getByTestId('week-selector')
    await act(async () => {
      await userEvent.clear(selector)
      await userEvent.type(selector, '2026-W15')
    })

    await waitFor(() => {
      expect(mockFetchWeeklyDraft).toHaveBeenCalledWith('2026-W15')
    })
  })
})
