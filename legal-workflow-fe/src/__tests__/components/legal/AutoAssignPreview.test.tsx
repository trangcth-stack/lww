import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { AutoAssignPreview } from '../../../components/legal/AutoAssignPreview'

vi.mock('../../../api/legalApi', () => ({
  autoAssign: vi.fn(),
}))

import { autoAssign } from '../../../api/legalApi'
const mockAutoAssign = vi.mocked(autoAssign)

describe('AutoAssignPreview', () => {
  beforeEach(() => vi.clearAllMocks())

  it('TC-6.1: After ingest success, autoAssign called with tsi_id', async () => {
    mockAutoAssign.mockResolvedValue({
      pic_id: 'EMP002', pic_name: 'TrangCTH', default_backup_name: 'LyNT',
      matched_rule: 'R21', match_reason: 'Keyword match: trademark',
      sla_hours: 120, sla_display: 'T+5',
    })
    render(<AutoAssignPreview tsiId="TSI001" />)
    await waitFor(() => {
      expect(mockAutoAssign).toHaveBeenCalledWith('TSI001')
    })
  })

  it('TC-6.2: Card shows PIC name', async () => {
    mockAutoAssign.mockResolvedValue({
      pic_id: 'EMP002', pic_name: 'TrangCTH', default_backup_name: 'LyNT',
      matched_rule: 'R21', sla_hours: 120, sla_display: 'T+5',
    })
    render(<AutoAssignPreview tsiId="TSI001" />)
    await waitFor(() => {
      expect(screen.getByText('TrangCTH')).toBeInTheDocument()
    })
  })

  it('TC-6.3: Null backup shows "—"', async () => {
    mockAutoAssign.mockResolvedValue({
      pic_id: 'EMP002', pic_name: 'TrangCTH', default_backup_name: null,
      matched_rule: 'R21', sla_hours: 120, sla_display: 'T+5',
    })
    render(<AutoAssignPreview tsiId="TSI001" />)
    await waitFor(() => {
      expect(screen.getByTestId('assign-backup')).toHaveTextContent('—')
    })
  })

  it('TC-6.4: SLA format correct', async () => {
    mockAutoAssign.mockResolvedValue({
      pic_id: 'EMP002', pic_name: 'TrangCTH', default_backup_name: null,
      matched_rule: 'R21', sla_hours: 120, sla_display: 'T+5',
    })
    render(<AutoAssignPreview tsiId="TSI001" />)
    await waitFor(() => {
      expect(screen.getByTestId('assign-sla')).toHaveTextContent('T+5 (120 giờ)')
    })
  })

  it('TC-6.5: Shows matched_rule code', async () => {
    mockAutoAssign.mockResolvedValue({
      pic_id: 'EMP002', pic_name: 'TrangCTH', matched_rule: 'R21', sla_hours: 120, sla_display: 'T+5',
    })
    render(<AutoAssignPreview tsiId="TSI001" />)
    await waitFor(() => {
      expect(screen.getByText('R21')).toBeInTheDocument()
    })
  })

  it('TC-6.6: Shows match_reason', async () => {
    mockAutoAssign.mockResolvedValue({
      pic_id: 'EMP002', pic_name: 'TrangCTH', matched_rule: 'R21',
      match_reason: 'Keyword match: trademark', sla_hours: 120, sla_display: 'T+5',
    })
    render(<AutoAssignPreview tsiId="TSI001" />)
    await waitFor(() => {
      expect(screen.getByText('Keyword match: trademark')).toBeInTheDocument()
    })
  })

  it('TC-6.7: Light gray background', async () => {
    mockAutoAssign.mockResolvedValue({
      pic_id: 'EMP002', pic_name: 'TrangCTH', matched_rule: 'R21', sla_hours: 120, sla_display: 'T+5',
    })
    render(<AutoAssignPreview tsiId="TSI001" />)
    await waitFor(() => {
      const card = screen.getByTestId('auto-assign-card')
      expect(card.className).toMatch(/bg-gray/)
    })
  })

  it('TC-6.8: Error shows warning message', async () => {
    mockAutoAssign.mockRejectedValue(new Error('No match'))
    render(<AutoAssignPreview tsiId="TSI001" />)
    await waitFor(() => {
      expect(screen.getByText(/vui lòng phân công thủ công/i)).toBeInTheDocument()
    })
  })

  it('TC-6.9: Loading state while pending', () => {
    mockAutoAssign.mockReturnValue(new Promise(() => {}))
    render(<AutoAssignPreview tsiId="TSI001" />)
    expect(screen.getByTestId('auto-assign-loading')).toBeInTheDocument()
  })
})
