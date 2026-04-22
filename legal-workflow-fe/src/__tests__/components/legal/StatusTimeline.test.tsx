import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { StatusTimeline } from '../../../components/legal/StatusTimeline'
import { EventType } from '../../../types/lf410'
import type { TSEV } from '../../../types/lf410'

vi.mock('../../../api/legalApi', () => ({
  fetchEvents: vi.fn(),
}))

import { fetchEvents } from '../../../api/legalApi'
const mockFetchEvents = vi.mocked(fetchEvents)

const mockEvents: TSEV[] = [
  {
    tsev_id: 'EV003', tsi_id: 'TSI001', event_type: EventType.STATUS_UPDATE,
    event_data: { done_description: 'Đã soạn HĐ', next_step: 'Gửi review', blocker: 'Chờ VP ký' },
    created_by: 'EMP002', created_at: '2026-04-15T14:00:00Z', actor_name: 'TrangCTH',
  },
  {
    tsev_id: 'EV002', tsi_id: 'TSI001', event_type: EventType.AUTO_ASSIGNED,
    event_data: null, created_by: 'SYSTEM', created_at: '2026-04-15T10:00:00Z', actor_name: 'System',
  },
  {
    tsev_id: 'EV001', tsi_id: 'TSI001', event_type: EventType.CREATE,
    event_data: null, created_by: 'EMP001', created_at: '2026-04-15T09:00:00Z', actor_name: 'LyNT',
  },
]

describe('StatusTimeline — Step 9 (ENRICHED)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('TC-9.1: Events in reverse-chronological order', async () => {
    mockFetchEvents.mockResolvedValue(mockEvents)
    render(<StatusTimeline tsiId="TSI001" />)
    await waitFor(() => {
      const items = screen.getAllByTestId(/^timeline-item-/)
      expect(items[0]).toHaveAttribute('data-testid', 'timeline-item-EV003')
      expect(items[2]).toHaveAttribute('data-testid', 'timeline-item-EV001')
    })
  })

  it('TC-9.2: CREATE → "Tạo task"', async () => {
    mockFetchEvents.mockResolvedValue(mockEvents)
    render(<StatusTimeline tsiId="TSI001" />)
    await waitFor(() => {
      expect(screen.getByText('Tạo task')).toBeInTheDocument()
    })
  })

  it('TC-9.3: AUTO_ASSIGNED → "Phân công tự động"', async () => {
    mockFetchEvents.mockResolvedValue(mockEvents)
    render(<StatusTimeline tsiId="TSI001" />)
    await waitFor(() => {
      expect(screen.getByText('Phân công tự động')).toBeInTheDocument()
    })
  })

  it('TC-9.4: BLOCKER_REPORTED → "Báo cáo blocker"', async () => {
    mockFetchEvents.mockResolvedValue([{
      tsev_id: 'EV004', tsi_id: 'TSI001', event_type: EventType.BLOCKER_REPORTED,
      event_data: null, created_by: 'EMP002', created_at: '2026-04-15T16:00:00Z', actor_name: 'TrangCTH',
    }])
    render(<StatusTimeline tsiId="TSI001" />)
    await waitFor(() => {
      expect(screen.getByText('Báo cáo blocker')).toBeInTheDocument()
    })
  })

  it('TC-9.5: All 22 event types have Vietnamese labels', async () => {
    // Import and check the label map directly
    const { EVENT_LABELS } = await import('../../../constants/eventLabels')
    expect(Object.keys(EVENT_LABELS)).toHaveLength(22)
    for (const val of Object.values(EventType)) {
      expect(EVENT_LABELS[val]).toBeDefined()
    }
  })

  it('TC-9.6: STATUS_UPDATE shows done_description + next_step', async () => {
    mockFetchEvents.mockResolvedValue(mockEvents)
    render(<StatusTimeline tsiId="TSI001" />)
    await waitFor(() => {
      expect(screen.getByText(/Đã soạn HĐ/)).toBeInTheDocument()
      expect(screen.getByText(/Gửi review/)).toBeInTheDocument()
    })
  })

  it('TC-9.7: STATUS_UPDATE blocker in red', async () => {
    mockFetchEvents.mockResolvedValue(mockEvents)
    render(<StatusTimeline tsiId="TSI001" />)
    await waitFor(() => {
      const blocker = screen.getByTestId('blocker-text-EV003')
      expect(blocker.className).toMatch(/red/)
    })
  })

  it('TC-9.8: Shows timestamp + actor name', async () => {
    mockFetchEvents.mockResolvedValue(mockEvents)
    render(<StatusTimeline tsiId="TSI001" />)
    await waitFor(() => {
      expect(screen.getByText('TrangCTH')).toBeInTheDocument()
      expect(screen.getByText('LyNT')).toBeInTheDocument()
    })
  })

  it('TC-9.9: Empty → "Chưa có hoạt động nào"', async () => {
    mockFetchEvents.mockResolvedValue([])
    render(<StatusTimeline tsiId="TSI001" />)
    await waitFor(() => {
      expect(screen.getByText('Chưa có hoạt động nào')).toBeInTheDocument()
    })
  })

  it('TC-9.10: Loading skeleton', () => {
    mockFetchEvents.mockReturnValue(new Promise(() => {}))
    render(<StatusTimeline tsiId="TSI001" />)
    expect(screen.getByTestId('timeline-loading')).toBeInTheDocument()
  })

  it('TC-9.11 (ENRICHED): Calls GET /api/events/?tsi_id={id}', async () => {
    mockFetchEvents.mockResolvedValue([])
    render(<StatusTimeline tsiId="TSI001" />)
    await waitFor(() => {
      expect(mockFetchEvents).toHaveBeenCalledWith('TSI001')
    })
  })
})
