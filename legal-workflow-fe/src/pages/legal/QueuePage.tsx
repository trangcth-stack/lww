import React, { useEffect, useState, useCallback, useRef } from 'react'
import { QueueTable, QueueSkeleton, PicDot } from '../../components/legal/QueueTable'
import { QueueFilters, type FilterParams } from '../../components/legal/QueueFilters'
import { TaskDetailDrawer } from '../../components/legal/TaskDetailDrawer'
import { TaskIngestDialog } from '../../components/legal/TaskIngestDialog'
import { KanbanBoard } from '../../components/legal/KanbanBoard'
import { StatusBadge } from '../../components/shared/StatusBadge'
import { UrgencyBadge } from '../../components/shared/UrgencyBadge'
import { ComplexityBadge } from '../../components/shared/ComplexityBadge'
import { DateCountdown } from '../../components/shared/DateCountdown'
import { StatusTimeline } from '../../components/legal/StatusTimeline'
import { fetchTasks, kanbanMove } from '../../api/legalApi'
import type { TSIExtended, IngestTaskResponse } from '../../types/lf410'
import { LegalType, TaskStatus } from '../../types/lf410'

// --- Helpers ---
const COUNTRY_FLAG: Record<string, string> = {
  VN: '🇻🇳', US: '🇺🇸', SG: '🇸🇬', JP: '🇯🇵', KR: '🇰🇷',
  CROSS: '🌐', FOUNDER: '🏢', ANY: '🌐',
}
function countryFlag(c?: string | null) { return c ? (COUNTRY_FLAG[c] || '🌐') : '🌐' }

const CHANNEL_ICON: Record<string, string> = {
  EMAIL: '📧', DISCORD: '💬', ZALO: '📱',
  MEETING: '👥', IN_PERSON: '🤝', AUTO: '🤖',
}

function statusGroupLabel(status: string): string {
  if (status === 'IN_PROGRESS' || status === 'WAITING_APPROVAL') return 'In Progress'
  if (status === 'NOT_START') return 'Not Started'
  if (status === 'COMPLETED') return 'Completed'
  return status
}

function legalTypeLabel(lt: string) {
  switch (lt) {
    case LegalType.A_ASSET: return 'IP/Asset'
    case LegalType.E_ENTITY: return 'Entity'
    case LegalType.L_LABOR: return 'Labor'
    default: return lt || '—'
  }
}

// --- Stat card ---
function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div style={{
        fontSize: 10, fontWeight: 700, textTransform: 'uppercase',
        letterSpacing: '0.08em', color: 'var(--text-3)',
        fontFamily: 'var(--font-mono)',
      }}>{label}</div>
      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-0)', fontFamily: 'var(--font-body)' }}>
        {children}
      </div>
    </div>
  )
}

// --- Quick action button ---
function ActionBtn({
  children, variant = 'default', onClick,
}: { children: React.ReactNode; variant?: 'default' | 'danger' | 'success'; onClick?: () => void }) {
  const colors: Record<string, { color: string; border: string; hover: string }> = {
    default: { color: 'var(--text-1)', border: 'var(--border)', hover: 'var(--s2)' },
    danger:  { color: 'var(--ut1-text)', border: 'oklch(0.85 0.08 25)', hover: 'var(--ut1-bg)' },
    success: { color: 'oklch(0.40 0.14 145)', border: 'oklch(0.82 0.08 145)', hover: 'oklch(0.93 0.04 145)' },
  }
  const c = colors[variant]
  return (
    <button
      onClick={onClick}
      style={{
        padding: '8px 13px', borderRadius: 7, fontSize: 12, fontWeight: 600,
        fontFamily: 'var(--font-body)', background: 'var(--s0)',
        border: `1px solid ${c.border}`, cursor: 'pointer',
        display: 'inline-flex', alignItems: 'center', gap: 5,
        color: c.color, transition: 'background 0.12s',
      }}
      onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = c.hover }}
      onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'var(--s0)' }}
    >
      {children}
    </button>
  )
}

// --- Inline detail pane ---
function InlineDetailPane({ task, onRefresh, onOpenFull }: {
  task: TSIExtended; onRefresh: () => void; onOpenFull: () => void
}) {
  const statusLabel = statusGroupLabel(task.status as string)
  const channel = task.request_channel as string | undefined
  const channelIcon = channel ? (CHANNEL_ICON[channel] || '📋') : null

  return (
    <div data-testid="inline-detail-pane" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {/* Hero */}
      <div style={{
        padding: '20px 24px 18px', borderBottom: '1px solid var(--border)',
        flexShrink: 0, background: 'var(--s0)',
      }}>
        {/* Breadcrumb */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 6,
          fontSize: 11, color: 'var(--text-3)', marginBottom: 10,
          fontFamily: 'var(--font-mono)',
        }}>
          <span>Queue</span>
          <span style={{ color: 'var(--border)' }}>›</span>
          <span>{statusLabel}</span>
          <span style={{ color: 'var(--border)' }}>›</span>
          <span style={{ color: 'var(--text-2)', fontWeight: 500 }}>
            {countryFlag(task.country)} {task.task_code_display || '—'}
          </span>
        </div>

        {/* Title */}
        <h2 style={{
          fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700,
          color: 'var(--text-0)', letterSpacing: '-0.02em', margin: '0 0 12px',
          lineHeight: 1.25,
        }}>
          {task.title}
        </h2>

        {/* Status + type badges */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
          <StatusBadge status={task.status} />
          <UrgencyBadge level={task.urgency_level as any} />
          <ComplexityBadge level={task.complexity_level as any} />
          <span style={{
            fontSize: 11, fontWeight: 600, fontFamily: 'var(--font-mono)',
            padding: '2px 7px', borderRadius: 4,
            background: 'var(--accent-muted)', color: 'var(--accent)',
          }}>
            {legalTypeLabel(task.legal_type)}
          </span>
        </div>

        {/* 4-col stats grid */}
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 14, paddingTop: 14, borderTop: '1px solid var(--border)',
        }}>
          <Stat label="PIC">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <PicDot picName={task.pic_name} assignedTo={task.assigned_to} size={20} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {task.pic_name || 'Unassigned'}
              </span>
            </div>
          </Stat>
          <Stat label="Deadline">
            {task.due_date
              ? <DateCountdown dueDate={task.due_date} />
              : <span style={{ color: 'var(--text-3)' }}>—</span>}
          </Stat>
          <Stat label="Urgency · Complexity">
            <span>{task.urgency_level} · {task.complexity_level}</span>
          </Stat>
          <Stat label="Channel">
            <span>{channelIcon} {channel || '—'}</span>
          </Stat>
        </div>
      </div>

      {/* Activity timeline */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 24px' }}>
        <div style={{
          fontSize: 10, fontWeight: 700, letterSpacing: '0.09em', textTransform: 'uppercase',
          color: 'var(--text-3)', fontFamily: 'var(--font-mono)', marginBottom: 12,
        }}>
          Activity
        </div>
        <StatusTimeline tsiId={task.tsi_id} key={task.tsi_id} />
      </div>

      {/* Quick Actions */}
      <div style={{ padding: '12px 24px', borderTop: '1px solid var(--border)', flexShrink: 0 }}>
        <div style={{
          fontSize: 10, fontWeight: 700, letterSpacing: '0.09em', textTransform: 'uppercase',
          color: 'var(--text-3)', fontFamily: 'var(--font-mono)', marginBottom: 10,
        }}>
          Quick Actions
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <ActionBtn onClick={onOpenFull}>📝 Update</ActionBtn>
          <ActionBtn variant="danger">🚨 Blocker</ActionBtn>
          {(task.status !== TaskStatus.COMPLETED) && (
            <ActionBtn variant="success">✅ Mark done</ActionBtn>
          )}
          {task.drive_link && <ActionBtn>📎 Drive</ActionBtn>}
          <ActionBtn onClick={onOpenFull}>↗ Full detail</ActionBtn>
        </div>
      </div>
    </div>
  )
}

// --- Empty state ---
function EmptyState({ hasFilters, onClear, onNew }: {
  hasFilters: boolean; onClear: () => void; onNew: () => void
}) {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', padding: '64px 24px', color: 'var(--text-3)',
      textAlign: 'center',
    }}>
      <div style={{
        width: 56, height: 56, borderRadius: '50%',
        background: 'var(--s2)', display: 'flex', alignItems: 'center',
        justifyContent: 'center', fontSize: 24, marginBottom: 14, opacity: 0.6,
      }}>
        📭
      </div>
      <p style={{ margin: '0 0 4px', fontSize: 13, fontWeight: 500, color: 'var(--text-1)', fontFamily: 'var(--font-body)' }}>
        Không có task nào
      </p>
      <p style={{ margin: '0 0 16px', fontSize: 12, color: 'var(--text-3)', fontFamily: 'var(--font-body)', lineHeight: 1.5 }}>
        {hasFilters ? 'Không có task nào match bộ lọc hiện tại.' : 'Queue đang trống.'}
      </p>
      <div style={{ display: 'flex', gap: 8 }}>
        {hasFilters && (
          <button
            onClick={onClear}
            style={{
              padding: '6px 13px', borderRadius: 7, fontSize: 12, fontWeight: 500,
              fontFamily: 'var(--font-body)', background: 'var(--s0)',
              border: '1px solid var(--border)', cursor: 'pointer', color: 'var(--text-1)',
            }}
          >
            Clear filters
          </button>
        )}
        <button
          onClick={onNew}
          style={{
            padding: '6px 13px', borderRadius: 7, fontSize: 12, fontWeight: 600,
            fontFamily: 'var(--font-body)', background: 'var(--brand)', color: '#fff',
            border: 'none', cursor: 'pointer',
          }}
        >
          + New task
        </button>
      </div>
    </div>
  )
}

// --- Main page ---
export function QueuePage() {
  const [tasks, setTasks] = useState<TSIExtended[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedTask, setSelectedTask] = useState<TSIExtended | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [ingestOpen, setIngestOpen] = useState(false)
  const [activeFilters, setActiveFilters] = useState<FilterParams>({})
  const [viewMode, setViewMode] = useState<'list' | 'board'>('list')
  const [isMobile, setIsMobile] = useState(false)
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false)
  const mobileOverlayRef = useRef<HTMLDivElement>(null)

  const loadTasks = useCallback(async (params?: Record<string, string>) => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchTasks(params)
      setTasks(data)
    } catch {
      setError('Không thể tải danh sách task')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadTasks() }, [loadTasks])

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 899px)')
    setIsMobile(mq.matches)
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  const handleFilterChange = useCallback((params: FilterParams) => {
    setActiveFilters(params)
    const queryParams: Record<string, string> = {}
    if (params.status) queryParams.status = params.status
    if (params.urgency) queryParams.urgency_level = params.urgency
    if (params.complexity) queryParams.complexity_level = params.complexity
    if (params.pic) queryParams.assigned_to = params.pic
    if (params.legal_type) queryParams.legal_type = params.legal_type
    if (params.search) queryParams.search = params.search
    loadTasks(queryParams)
  }, [loadTasks])

  const hasFilters = Object.values(activeFilters).some(Boolean)

  const handleClearFilters = () => {
    setActiveFilters({})
    loadTasks()
  }

  const handleRefresh = () => { loadTasks(); setDrawerOpen(false) }
  const handleIngestSuccess = (_result: IngestTaskResponse) => { setIngestOpen(false); loadTasks() }
  const handleRowClick = (task: TSIExtended) => {
    setSelectedTask(task)
    setDrawerOpen(false)
    if (isMobile) setMobileDetailOpen(true)
  }
  const handleKanbanMove = useCallback(async (tsiId: string, newStatus: string) => {
    await kanbanMove(tsiId, newStatus)
    await loadTasks()
  }, [loadTasks])

  // Count critical for display
  const criticalCount = tasks.filter(t =>
    t.urgency_level === 'UT1' as any &&
    (t.status === TaskStatus.IN_PROGRESS || t.status === TaskStatus.WAITING_APPROVAL)
  ).length

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
      {/* Top bar */}
      <div style={{ padding: '12px 20px 10px', borderBottom: '1px solid var(--border)', flexShrink: 0, background: 'var(--s0)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, minWidth: 0 }}>
            <h1 style={{
              fontFamily: 'var(--font-display)', fontSize: 19, fontWeight: 700,
              color: 'var(--text-0)', letterSpacing: '-0.02em', margin: 0, flexShrink: 0,
            }}>
              NOWA200
            </h1>
            {!loading && (
              <span style={{ fontSize: 11, color: 'var(--text-3)', fontFamily: 'var(--font-mono)', whiteSpace: 'nowrap' }}>
                {tasks.length} tasks
                {criticalCount > 0 && (
                  <span style={{ marginLeft: 6, color: 'var(--ut1-text)', fontWeight: 700 }}>
                    · {criticalCount} critical
                  </span>
                )}
              </span>
            )}
          </div>
          <div style={{ flex: 1 }} />
          {/* View toggle */}
          <div style={{
            display: 'flex', borderRadius: 7, overflow: 'hidden',
            border: '1px solid var(--border)',
          }}>
            {(['list', 'board'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                title={mode === 'list' ? 'List view' : 'Board view'}
                style={{
                  padding: '6px 11px', fontSize: 12, fontWeight: 600,
                  fontFamily: 'var(--font-body)', cursor: 'pointer',
                  background: viewMode === mode ? 'var(--brand)' : 'var(--s0)',
                  color: viewMode === mode ? '#fff' : 'var(--text-2)',
                  border: 'none', transition: 'background 0.12s, color 0.12s',
                }}
              >
                {mode === 'list' ? '≡ List' : '⊞ Board'}
              </button>
            ))}
          </div>
          <button
            data-testid="btn-ingest"
            onClick={() => setIngestOpen(true)}
            style={{
              padding: '7px 14px', borderRadius: 7, fontSize: 13, fontWeight: 500,
              fontFamily: 'var(--font-body)', background: 'var(--brand)', color: '#fff',
              border: 'none', cursor: 'pointer', letterSpacing: '-0.01em', transition: 'opacity 0.12s',
            }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.opacity = '0.88' }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.opacity = '1' }}
          >
            + Nhập task mới
          </button>
        </div>
        <QueueFilters onFilterChange={handleFilterChange} />
      </div>

      {/* Content area — list or board */}
      {viewMode === 'board' ? (
        /* Board view — full width Kanban */
        <div style={{ flex: 1, overflow: 'hidden' }}>
          {loading && (
            <div style={{ padding: '24px' }}>
              <QueueSkeleton />
            </div>
          )}
          {error && !loading && (
            <div style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              justifyContent: 'center', padding: '48px 24px', textAlign: 'center',
            }}>
              <p style={{ margin: '0 0 12px', fontSize: 13, color: 'var(--ut1-text)', fontWeight: 500 }}>
                ⚠️ Không tải được queue
              </p>
              <button
                onClick={() => loadTasks()}
                style={{
                  padding: '6px 14px', borderRadius: 7, fontSize: 12, fontWeight: 600,
                  background: 'var(--brand)', color: '#fff', border: 'none', cursor: 'pointer',
                }}
              >↻ Retry</button>
            </div>
          )}
          {!loading && !error && (
            <KanbanBoard
              tasks={tasks}
              selectedTaskId={selectedTask?.tsi_id}
              onTaskClick={(task) => { setSelectedTask(task); setDrawerOpen(true) }}
              onMoveRequest={handleKanbanMove}
            />
          )}
        </div>
      ) : (
        /* List view — 2-pane */
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
          {/* Left pane */}
          <div style={{ width: isMobile ? '100%' : 'clamp(340px, 40%, 460px)', borderRight: isMobile ? 'none' : '1px solid var(--border)', overflowY: 'auto', flexShrink: 0 }}>
            {loading && <QueueSkeleton />}

            {error && !loading && (
              <div style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center',
                justifyContent: 'center', padding: '48px 24px', textAlign: 'center',
              }}>
                <div style={{
                  width: 48, height: 48, borderRadius: '50%',
                  background: 'var(--ut1-bg)', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', fontSize: 20, marginBottom: 12,
                }}>⚠️</div>
                <p style={{ margin: '0 0 4px', fontSize: 13, fontWeight: 500, color: 'var(--ut1-text)' }}>
                  Không tải được queue
                </p>
                <p style={{ margin: '0 0 14px', fontSize: 12, color: 'var(--text-3)', lineHeight: 1.5 }}>
                  {error}
                </p>
                <button
                  onClick={() => loadTasks()}
                  style={{
                    padding: '6px 14px', borderRadius: 7, fontSize: 12, fontWeight: 600,
                    background: 'var(--brand)', color: '#fff', border: 'none', cursor: 'pointer',
                  }}
                >↻ Retry</button>
              </div>
            )}

            {!loading && !error && tasks.length === 0 && (
              <EmptyState
                hasFilters={hasFilters}
                onClear={handleClearFilters}
                onNew={() => setIngestOpen(true)}
              />
            )}

            {!loading && !error && tasks.length > 0 && (
              <QueueTable
                tasks={tasks}
                onRowClick={handleRowClick}
                selectedTaskId={selectedTask?.tsi_id}
              />
            )}
          </div>

          {/* Right pane — desktop only */}
          {!isMobile && (
            <div style={{ flex: 1, overflowY: 'auto', background: 'var(--s1)' }}>
              {selectedTask ? (
                <InlineDetailPane
                  task={selectedTask}
                  onRefresh={handleRefresh}
                  onOpenFull={() => setDrawerOpen(true)}
                />
              ) : (
                <div style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                  height: '100%', color: 'var(--text-3)', gap: 10,
                }}>
                  <div style={{ fontSize: 32, opacity: 0.2 }}>⚖</div>
                  <p style={{ fontSize: 13, fontFamily: 'var(--font-body)', margin: 0 }}>Select a task to view details</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Mobile detail overlay — slides in from right */}
      {isMobile && selectedTask && (
        <div
          ref={mobileOverlayRef}
          style={{
            position: 'fixed', inset: 0, zIndex: 50,
            background: 'var(--s0)',
            transform: mobileDetailOpen ? 'translateX(0)' : 'translateX(100%)',
            transition: 'transform 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
            display: 'flex', flexDirection: 'column',
          }}
          aria-modal="true"
          role="dialog"
          aria-label="Task detail"
        >
          <div style={{
            padding: '10px 16px',
            borderBottom: '1px solid var(--border)',
            display: 'flex', alignItems: 'center', gap: 10,
            background: 'var(--s0)', flexShrink: 0,
          }}>
            <button
              onClick={() => setMobileDetailOpen(false)}
              aria-label="Back to queue"
              style={{
                padding: '6px 12px', borderRadius: 6, fontSize: 12, fontWeight: 500,
                fontFamily: 'var(--font-body)', background: 'var(--s2)',
                border: '1px solid var(--border)', cursor: 'pointer',
                color: 'var(--text-1)', display: 'flex', alignItems: 'center', gap: 5,
              }}
            >
              ← Queue
            </button>
            <span style={{ fontSize: 12, color: 'var(--text-3)', fontFamily: 'var(--font-mono)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {selectedTask.task_code_display}
            </span>
          </div>
          <div style={{ flex: 1, overflowY: 'auto' }}>
            <InlineDetailPane
              task={selectedTask}
              onRefresh={() => { setMobileDetailOpen(false); handleRefresh() }}
              onOpenFull={() => setDrawerOpen(true)}
            />
          </div>
        </div>
      )}

      {drawerOpen && selectedTask && (
        <TaskDetailDrawer task={selectedTask} onClose={() => setDrawerOpen(false)} onRefresh={handleRefresh} />
      )}

      <TaskIngestDialog open={ingestOpen} onClose={() => setIngestOpen(false)} onSuccess={handleIngestSuccess} />
    </div>
  )
}
