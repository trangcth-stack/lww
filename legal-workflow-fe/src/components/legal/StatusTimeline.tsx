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

function TimelineDot() {
  return (
    <div style={{
      width: 8, height: 8, borderRadius: '50%',
      background: 'var(--s4)', flexShrink: 0,
      marginTop: 4,
    }} />
  )
}

function TimelineConnector() {
  return (
    <div style={{
      width: 1, background: 'var(--s4)',
      flexGrow: 1, minHeight: 8,
      alignSelf: 'stretch', margin: '2px 0',
    }} />
  )
}

export function StatusTimeline({ tsiId, refreshKey }: StatusTimelineProps) {
  const [events, setEvents] = useState<TSEV[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    fetchEvents(tsiId)
      .then((data) => {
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
      <div data-testid="timeline-loading" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {[1, 2, 3].map((i) => (
          <div key={i} style={{
            height: 32, borderRadius: 6,
            background: 'var(--s3)',
            animation: 'shimmer 1.5s infinite',
          }} />
        ))}
        <style>{`@keyframes shimmer{0%{opacity:1}50%{opacity:0.4}100%{opacity:1}}`}</style>
      </div>
    )
  }

  if (events.length === 0) {
    return (
      <p style={{ fontSize: 12, color: 'var(--text-3)', fontFamily: 'var(--font-body)', margin: 0 }}>
        Chưa có hoạt động nào
      </p>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {events.map((ev, idx) => {
        const isLast = idx === events.length - 1
        const eventData = ev.event_data as Record<string, string> | null
        const hasStatusUpdate = ev.event_type === EventType.STATUS_UPDATE && eventData

        return (
          <div
            key={ev.tsev_id}
            data-testid={`timeline-item-${ev.tsev_id}`}
            style={{ display: 'flex', gap: 10 }}
          >
            {/* Left: dot + connector */}
            <div style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              width: 8, flexShrink: 0,
            }}>
              <TimelineDot />
              {!isLast && <TimelineConnector />}
            </div>

            {/* Right: content */}
            <div style={{
              paddingBottom: isLast ? 0 : 16,
              flex: 1, minWidth: 0,
            }}>
              {/* Meta row */}
              <div style={{
                display: 'flex', alignItems: 'center', gap: 8,
                marginBottom: 2,
              }}>
                <span style={{
                  fontSize: 11, color: 'var(--text-3)',
                  fontFamily: 'var(--font-mono)',
                }}>
                  {formatTimestamp(ev.created_at)}
                </span>
                <span style={{
                  fontSize: 11, fontWeight: 600, color: 'var(--text-2)',
                  fontFamily: 'var(--font-body)',
                }}>
                  {(ev as any).actor_name || ev.created_by}
                </span>
              </div>

              {/* Event label */}
              <div style={{
                fontSize: 12.5, fontWeight: 500, color: 'var(--text-1)',
                fontFamily: 'var(--font-body)', marginBottom: hasStatusUpdate ? 6 : 0,
              }}>
                {EVENT_LABELS[ev.event_type] || ev.event_type}
              </div>

              {/* STATUS_UPDATE detail */}
              {hasStatusUpdate && (
                <div style={{
                  display: 'flex', flexDirection: 'column', gap: 3,
                  padding: '6px 10px',
                  background: 'var(--s2)',
                  borderRadius: 6,
                  fontSize: 11.5,
                  fontFamily: 'var(--font-body)',
                }}>
                  {eventData.done_description && (
                    <div>
                      <span style={{ color: 'var(--text-3)' }}>[Đã làm]</span>{' '}
                      <span style={{ color: 'var(--text-1)' }}>{eventData.done_description}</span>
                    </div>
                  )}
                  {eventData.next_step && (
                    <div>
                      <span style={{ color: 'var(--text-3)' }}>[Next step]</span>{' '}
                      <span style={{ color: 'var(--text-1)' }}>{eventData.next_step}</span>
                    </div>
                  )}
                  {eventData.blocker && (
                    <div data-testid={`blocker-text-${ev.tsev_id}`}>
                      <span style={{ color: 'var(--text-3)' }}>[Blocker]</span>{' '}
                      <span style={{ color: 'var(--ut1-text)', fontWeight: 600 }}>{eventData.blocker}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
