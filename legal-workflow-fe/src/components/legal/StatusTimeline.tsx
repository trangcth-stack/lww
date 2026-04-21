import { useEffect, useState } from 'react'
import { fetchEvents } from '../../api/legalApi'
import { EVENT_LABELS } from '../../constants/eventLabels'
import { EventType } from '../../types/lf410'
import type { TSEV } from '../../types/lf410'

interface StatusTimelineProps {
  tsiId: string
  refreshKey?: number
}

function formatTimestamp(iso: string): string {
  const d = new Date(iso)
  const day = String(d.getDate()).padStart(2, '0')
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const hours = String(d.getHours()).padStart(2, '0')
  const mins = String(d.getMinutes()).padStart(2, '0')
  return `${day}/${month} ${hours}:${mins}`
}

export function StatusTimeline({ tsiId, refreshKey }: StatusTimelineProps) {
  const [events, setEvents] = useState<TSEV[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    fetchEvents(tsiId)
      .then((data) => {
        // Sort reverse chronological
        const sorted = [...data].sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        )
        setEvents(sorted)
        setLoading(false)
      })
      .catch(() => {
        setEvents([])
        setLoading(false)
      })
  }, [tsiId, refreshKey])

  if (loading) {
    return (
      <div data-testid="timeline-loading" className="space-y-2">
        {[1, 2, 3].map((i) => (
          <div key={i} className="animate-pulse h-8 bg-gray-100 rounded" />
        ))}
      </div>
    )
  }

  if (events.length === 0) {
    return <p className="text-gray-400 text-sm">Chưa có hoạt động nào</p>
  }

  return (
    <div className="space-y-3">
      <h3 className="font-medium text-sm">Lịch sử hoạt động</h3>
      {events.map((ev) => (
        <div
          key={ev.tsev_id}
          data-testid={`timeline-item-${ev.tsev_id}`}
          className="border-l-2 border-gray-200 pl-3 py-1"
        >
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <span>{formatTimestamp(ev.created_at)}</span>
            <span className="font-medium text-gray-700">{ev.actor_name || ev.created_by}</span>
          </div>
          <div className="text-sm font-medium mt-0.5">
            {EVENT_LABELS[ev.event_type] || ev.event_type}
          </div>
          {ev.event_type === EventType.STATUS_UPDATE && ev.event_data && (
            <div className="mt-1 text-xs space-y-0.5">
              <div>
                <span className="text-gray-500">[Đã làm]:</span>{' '}
                {(ev.event_data as any).done_description}
              </div>
              <div>
                <span className="text-gray-500">[Next step]:</span>{' '}
                {(ev.event_data as any).next_step}
              </div>
              {(ev.event_data as any).blocker && (
                <div data-testid={`blocker-text-${ev.tsev_id}`} className="text-red-600">
                  <span className="text-gray-500">[Blocker]:</span>{' '}
                  {(ev.event_data as any).blocker}
                </div>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
