import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { SectionE } from '../../../components/legal/weekly/SectionE'
import { SubmitDeadline } from '../../../components/legal/weekly/SubmitDeadline'

vi.mock('../../../api/legalApi', () => ({
  fetchWeeklyDraft: vi.fn(),
  submitWeeklyReport: vi.fn(),
}))

import { submitWeeklyReport } from '../../../api/legalApi'
const mockSubmitWeeklyReport = vi.mocked(submitWeeklyReport)

describe('SectionE — Step 15', () => {
  it('TC-15.1: Section E editable textarea', () => {
    const onChange = vi.fn()
    render(<SectionE value="" onChange={onChange} />)
    const textarea = screen.getByTestId('section-e-textarea')
    expect(textarea).toBeInTheDocument()
    expect(textarea).not.toBeDisabled()
  })

  it('TC-15.1b: Typing in Section E calls onChange', async () => {
    const onChange = vi.fn()
    render(<SectionE value="" onChange={onChange} />)
    await act(async () => {
      await userEvent.type(screen.getByTestId('section-e-textarea'), 'Xin ý kiến sếp')
    })
    expect(onChange).toHaveBeenCalled()
  })
})

describe('SubmitDeadline — Step 15', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers({ shouldAdvanceTime: true })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  // Helper: set fake time. Deadline = 17:00 Tuesday Asia/Ho_Chi_Minh (UTC+7) = 10:00 UTC Tuesday
  function setFakeTime(isoString: string) {
    vi.setSystemTime(new Date(isoString))
  }

  it('TC-15.2: Submit enabled before deadline', () => {
    // Monday 10:00 UTC = Monday 17:00 VN → before Tuesday 17:00
    setFakeTime('2026-04-13T10:00:00Z')
    render(<SubmitDeadline wrpId="WRP001" sectionEText="test" onSubmitted={() => {}} />)
    expect(screen.getByTestId('btn-submit-weekly')).not.toBeDisabled()
  })

  it('TC-15.3: Green countdown before deadline (>2h)', () => {
    // Tuesday 06:00 UTC = 13:00 VN → 4h before 17:00 → green
    setFakeTime('2026-04-14T06:00:00Z')
    render(<SubmitDeadline wrpId="WRP001" sectionEText="test" onSubmitted={() => {}} />)
    const countdown = screen.getByTestId('submit-countdown')
    expect(countdown).toBeInTheDocument()
    expect(countdown.textContent).toMatch(/Còn/)
    expect(countdown.className).toMatch(/green/)
  })

  it('TC-15.4: Red bold within 2 hours', () => {
    // Tuesday 08:30 UTC = 15:30 VN → 1.5h before 17:00 → red
    setFakeTime('2026-04-14T08:30:00Z')
    render(<SubmitDeadline wrpId="WRP001" sectionEText="test" onSubmitted={() => {}} />)
    const countdown = screen.getByTestId('submit-countdown')
    expect(countdown.textContent).toMatch(/Còn/)
    expect(countdown.className).toMatch(/red/)
    expect(countdown.className).toMatch(/font-bold/)
  })

  it('TC-15.5: After deadline → disabled + "Đã quá hạn"', () => {
    // Tuesday 11:00 UTC = 18:00 VN → past deadline
    setFakeTime('2026-04-14T11:00:00Z')
    render(<SubmitDeadline wrpId="WRP001" sectionEText="test" onSubmitted={() => {}} />)
    expect(screen.getByTestId('btn-submit-weekly')).toBeDisabled()
    expect(screen.getByText(/Đã quá hạn/)).toBeInTheDocument()
  })

  it('TC-15.6: Submit calls correct API', async () => {
    setFakeTime('2026-04-13T10:00:00Z')
    mockSubmitWeeklyReport.mockResolvedValue(undefined)
    const onSubmitted = vi.fn()
    render(<SubmitDeadline wrpId="WRP001" sectionEText="Cần duyệt" onSubmitted={onSubmitted} />)

    await act(async () => {
      screen.getByTestId('btn-submit-weekly').click()
    })

    await waitFor(() => {
      expect(mockSubmitWeeklyReport).toHaveBeenCalledWith('WRP001', 'Cần duyệt')
    })
  })

  it('TC-15.7: Success confirmation', async () => {
    setFakeTime('2026-04-13T10:00:00Z')
    mockSubmitWeeklyReport.mockResolvedValue(undefined)
    const onSubmitted = vi.fn()
    render(<SubmitDeadline wrpId="WRP001" sectionEText="" onSubmitted={onSubmitted} />)

    await act(async () => {
      screen.getByTestId('btn-submit-weekly').click()
    })

    await waitFor(() => {
      expect(onSubmitted).toHaveBeenCalled()
    })
    expect(screen.getByText(/thành công/)).toBeInTheDocument()
  })

  it('TC-15.8: Timezone Asia/Ho_Chi_Minh', () => {
    // Wednesday 00:00 UTC = Wednesday 07:00 VN → past Tuesday 17:00 → deadline passed
    setFakeTime('2026-04-15T00:00:00Z')
    render(<SubmitDeadline wrpId="WRP001" sectionEText="test" onSubmitted={() => {}} />)
    expect(screen.getByTestId('btn-submit-weekly')).toBeDisabled()
    expect(screen.getByText(/Đã quá hạn/)).toBeInTheDocument()
  })
})
