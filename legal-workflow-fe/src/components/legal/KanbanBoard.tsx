import React, { useState } from 'react'
import type { TSIExtended } from '../../types/lf410'
import { TaskStatus } from '../../types/lf410'
import { DateCountdown } from '../shared/DateCountdown'
import { PicDot } from './QueueTable'

const COUNTRY_FLAG: Record<string, string> = {
  VN: '🇻🇳', US: '🇺🇸', SG: '🇸🇬', JP: '🇯🇵', KR: '🇰🇷',
  CROSS: '🌐', FOUNDER: '🏢', ANY: '🌐',
}
function countryFlag(c?: string | null) { return c ? (COUNTRY_FLAG[c] || '🌐') : '🌐' }

const UT_COLOR: Record<string, { bg: string; text: string }> = {
  UT1: { bg: 'var(--ut1-bg)', text: 'var(--ut1-text)' },
  UT2: { bg: 'var(--ut2-bg)', text: 'var(--ut2-text)' },
  UT3: { bg: 'var(--ut3-bg)', text: 'var(--ut3-text)' },
}
const TYPE_COLOR: Record<string, { bg: string; text: string }> = {
  A_ASSET: { bg: 'var(--type-ip-bg)',     text: 'var(--type-ip-text)' },
  E_ENTITY: { bg: 'var(--type-entity-bg)', text: 'var(--type-entity-text)' },
  L_LABOR: { bg: 'var(--type-labor-bg)',  text: 'var(--type-labor-text)' },
}
const TYPE_LABEL: Record<string, string> = {
  A_ASSET: 'IP', E_ENTITY: 'Entity', L_LABOR: 'Labor',
}

const MOVE_BUTTONS: Record<string, { status: string; label: string }[]> = {
  NOT_START: [
    { status: 'IN_PROGRESS', label: '▶ Start' },
  ],
  IN_PROGRESS: [
    { status: 'NOT_START',  label: '⏸ Reset' },
    { status: 'COMPLETED',  label: '✓ Done' },
    { status: 'CANCELLED',  label: '✕ Cancel' },
  ],
  WAITING_APPROVAL: [
    { status: 'IN_PROGRESS', label: '↩ Resume' },
  ],
}

function moveButtonStyle(targetStatus: string): React.CSSProperties {
  if (targetStatus === 'IN_PROGRESS') return { color: 'var(--brand-dark)', background: 'var(--brand-100)' }
  if (targetStatus === 'COMPLETED')   return { color: 'var(--ut3-text)', background: 'var(--ut3-bg)' }
  if (targetStatus === 'CANCELLED')   return { color: 'var(--ut1-text)', background: 'var(--ut1-bg)' }
  return { color: 'var(--text-2)', background: 'var(--s3)' }
}

interface KanbanColumn {
  id: string
  label: string
  statuses: string[]
  accent: string
  emptyMsg: string
}

const COLUMNS: KanbanColumn[] = [
  {
    id: 'not_started',
    label: 'Not Started',
    statuses: ['NOT_START'],
    accent: 'var(--accent)',
    emptyMsg: 'No new tasks',
  },
  {
    id: 'in_progress',
    label: 'In Progress',
    statuses: ['IN_PROGRESS', 'WAITING_APPROVAL'],
    accent: 'var(--amber)',
    emptyMsg: 'No active tasks',
  },
  {
    id: 'done',
    label: 'Done',
    statuses: ['COMPLETED', 'CANCELLED'],
    accent: 'var(--green)',
    emptyMsg: 'No completed tasks',
  },
]

function Pill({ children, bg, text }: { children: React.ReactNode; bg: string; text: string }) {
  return (
    <span style={{
      fontSize: 9, fontWeight: 700, padding: '1px 5px', borderRadius: 3,
      background: bg, color: text, letterSpacing: '0.3px',
      fontFamily: 'var(--font-mono)', flexShrink: 0,
    }}>
      {children}
    </span>
  )
}

function KanbanCard({ task, selected, onClick, onMoveRequest }: {
  task: TSIExtended
  selected: boolean
  onClick: () => void
  onMoveRequest?: (tsiId: string, newStatus: string) => Promise<void>
}) {
  const [moving, setMoving] = useState<string | null>(null)

  const ut = task.urgency_level as string
  const lt = task.legal_type as string
  const cx = task.complexity_level as string
  const isUT1 = ut === 'UT1'
  const utColors = UT_COLOR[ut] || UT_COLOR.UT3
  const typeColors = TYPE_COLOR[lt] || { bg: 'var(--s2)', text: 'var(--text-2)' }
  const isNew = task.status === TaskStatus.NOT_START
  const isTerminal = task.status === 'COMPLETED' || task.status === 'CANCELLED'
  const moveButtons = MOVE_BUTTONS[task.status as string] ?? []

  const cardBg = selected ? 'var(--brand-subtle)' : isUT1 ? 'var(--ut1-bg)' : 'var(--s0)'
  const cardBorderColor = selected ? 'var(--brand-200)' : 'var(--border)'

  const handleMove = async (e: React.MouseEvent, newStatus: string) => {
    e.stopPropagation()
    if (!onMoveRequest || moving) return
    setMoving(newStatus)
    try { await onMoveRequest(task.tsi_id, newStatus) }
    finally { setMoving(null) }
  }

  return (
    <div
      data-testid={`kanban-card-${task.tsi_id}`}
      onClick={onClick}
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      aria-label={`${task.task_code_display || 'Task'}: ${task.title}`}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick() } }}
      className="kanban-card"
      style={{
        background: cardBg,
        border: `1px solid ${cardBorderColor}`,
        borderRadius: 7,
        padding: '9px 11px',
        cursor: 'pointer',
        transition: 'border-color 0.12s, background 0.12s',
        opacity: moving ? 0.65 : 1,
        outline: 'none',
      }}
      onMouseEnter={(e) => {
        if (!selected) (e.currentTarget as HTMLElement).style.borderColor = 'var(--s5)'
      }}
      onMouseLeave={(e) => {
        if (!selected) (e.currentTarget as HTMLElement).style.borderColor = cardBorderColor
      }}
    >
      {/* Row 1: type pill + code + NEW badge | country flag */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
          <Pill bg={typeColors.bg} text={typeColors.text}>{TYPE_LABEL[lt] || lt}</Pill>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-3)', fontWeight: 600, flexShrink: 0 }}>
            {task.task_code_display || '—'}
          </span>
          {isNew && (
            <span style={{
              fontSize: 8, fontWeight: 700, fontFamily: 'var(--font-mono)',
              color: 'var(--accent)', background: 'var(--accent-muted)',
              padding: '1px 3px', borderRadius: 2, letterSpacing: '0.06em', flexShrink: 0,
            }}>NEW</span>
          )}
        </div>
        <span style={{ fontSize: 12, lineHeight: 1, flexShrink: 0 }}>{countryFlag(task.country)}</span>
      </div>

      {/* Row 2: title — 2-line clamp */}
      <div style={{
        fontSize: 12.5, fontWeight: selected ? 600 : 500,
        color: 'var(--text-0)', lineHeight: 1.35,
        fontFamily: 'var(--font-body)',
        marginBottom: 8,
        display: '-webkit-box',
        WebkitLineClamp: 2,
        WebkitBoxOrient: 'vertical' as const,
        overflow: 'hidden',
      }}>
        {task.title}
      </div>

      {/* Row 3: urgency + complexity | PIC + DDL */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'nowrap' }}>
        <Pill bg={utColors.bg} text={utColors.text}>{ut}</Pill>
        {cx && <Pill bg="var(--s2)" text="var(--text-2)">{cx}</Pill>}
        <div style={{ flex: 1 }} />
        <PicDot picName={task.pic_name} assignedTo={task.assigned_to} size={16} />
        {task.due_date && (
          <span style={{ flexShrink: 0 }}>
            <DateCountdown dueDate={task.due_date} compact hideOverdue={isTerminal} />
          </span>
        )}
      </div>

      {/* Row 4: move buttons */}
      {onMoveRequest && moveButtons.length > 0 && (
        <div style={{
          display: 'flex', gap: 5, marginTop: 9,
          paddingTop: 8, borderTop: '1px solid var(--border)',
          flexWrap: 'wrap',
        }}>
          {moveButtons.map((btn) => (
            <button
              key={btn.status}
              onClick={(e) => handleMove(e, btn.status)}
              disabled={moving !== null}
              style={{
                padding: '3px 8px', borderRadius: 4, fontSize: 10, fontWeight: 700,
                fontFamily: 'var(--font-mono)', cursor: moving ? 'not-allowed' : 'pointer',
                border: 'none', letterSpacing: '0.04em',
                opacity: moving === btn.status ? 0.6 : 1,
                transition: 'opacity 0.12s',
                display: 'inline-flex', alignItems: 'center', gap: 4,
                ...moveButtonStyle(btn.status),
              }}
            >
              {moving === btn.status ? '…' : btn.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function Column({ col, tasks, selectedTaskId, onTaskClick, onMoveRequest }: {
  col: KanbanColumn
  tasks: TSIExtended[]
  selectedTaskId?: string
  onTaskClick: (task: TSIExtended) => void
  onMoveRequest?: (tsiId: string, newStatus: string) => Promise<void>
}) {
  const ut1Count = tasks.filter((t) => t.urgency_level === 'UT1').length

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      minWidth: 220,
      flex: '1 1 0',
      background: 'var(--s1)',
      borderRadius: 8,
      overflow: 'hidden',
      border: '1px solid var(--border)',
    }}>
      {/* Column header */}
      <div style={{
        padding: '10px 13px 9px',
        display: 'flex',
        alignItems: 'center',
        gap: 7,
        borderBottom: `2px solid ${col.accent}`,
        background: 'var(--s0)',
        flexShrink: 0,
      }}>
        <span style={{
          fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase',
          letterSpacing: '0.08em', color: 'var(--text-2)',
          fontFamily: 'var(--font-mono)', flex: 1,
        }}>
          {col.label}
        </span>
        {ut1Count > 0 && (
          <span style={{
            fontSize: 9, fontWeight: 700, fontFamily: 'var(--font-mono)',
            background: 'var(--ut1-bg)', color: 'var(--ut1-text)',
            padding: '1px 5px', borderRadius: 3,
          }}>
            {ut1Count} UT1
          </span>
        )}
        <span style={{
          fontSize: 10, fontWeight: 700, fontFamily: 'var(--font-mono)',
          background: tasks.length > 0 ? col.accent : 'var(--border)',
          color: tasks.length > 0 ? 'var(--s0)' : 'var(--text-3)',
          padding: '1px 7px', borderRadius: 999,
        }}>
          {tasks.length}
        </span>
      </div>

      {/* Cards */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: 9,
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
      }}>
        {tasks.length === 0 ? (
          <div style={{
            textAlign: 'center', padding: '28px 12px',
            fontSize: 12, color: 'var(--text-3)',
            fontFamily: 'var(--font-body)',
          }}>
            {col.emptyMsg}
          </div>
        ) : (
          tasks.map((task) => (
            <KanbanCard
              key={task.tsi_id}
              task={task}
              selected={task.tsi_id === selectedTaskId}
              onClick={() => onTaskClick(task)}
              onMoveRequest={onMoveRequest}
            />
          ))
        )}
      </div>
    </div>
  )
}

interface KanbanBoardProps {
  tasks: TSIExtended[]
  selectedTaskId?: string
  onTaskClick?: (task: TSIExtended) => void
  onMoveRequest?: (tsiId: string, newStatus: string) => Promise<void>
}

export function KanbanBoard({ tasks, selectedTaskId, onTaskClick, onMoveRequest }: KanbanBoardProps) {
  return (
    <div style={{
      display: 'flex',
      gap: 10,
      padding: '12px 14px',
      height: '100%',
      overflowX: 'auto',
      overflowY: 'hidden',
      alignItems: 'stretch',
    }}>
      <style>{`
        .kanban-card:focus-visible {
          outline: 2px solid var(--brand);
          outline-offset: -2px;
        }
      `}</style>
      {COLUMNS.map((col) => {
        const colTasks = tasks.filter((t) => col.statuses.includes(t.status as string))
        return (
          <Column
            key={col.id}
            col={col}
            tasks={colTasks}
            selectedTaskId={selectedTaskId}
            onTaskClick={(task) => onTaskClick?.(task)}
            onMoveRequest={onMoveRequest}
          />
        )
      })}
    </div>
  )
}
