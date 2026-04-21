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
  UT1: { bg: 'oklch(0.93 0.04 25)', text: 'oklch(0.42 0.18 25)' },
  UT2: { bg: 'oklch(0.93 0.05 55)', text: 'oklch(0.48 0.15 55)' },
  UT3: { bg: 'oklch(0.90 0.04 145)', text: 'oklch(0.40 0.12 145)' },
}
const TYPE_COLOR: Record<string, { bg: string; text: string }> = {
  A_ASSET: { bg: 'oklch(0.90 0.04 280)', text: 'oklch(0.42 0.14 280)' },
  E_ENTITY: { bg: 'oklch(0.90 0.04 220)', text: 'oklch(0.38 0.14 220)' },
  L_LABOR: { bg: 'oklch(0.93 0.06 60)', text: 'oklch(0.42 0.12 60)' },
}
const TYPE_LABEL: Record<string, string> = {
  A_ASSET: 'IP', E_ENTITY: 'Entity', L_LABOR: 'Labor',
}

// Move buttons per source status — mirrors backend ALLOWED_TRANSITIONS
const MOVE_BUTTONS: Record<string, { status: string; label: string; color: string; bg: string }[]> = {
  NOT_START: [
    { status: 'IN_PROGRESS', label: '▶ Start', color: '#fff', bg: 'var(--brand)' },
  ],
  IN_PROGRESS: [
    { status: 'NOT_START',  label: '⏸ Reset',  color: 'var(--text-2)', bg: 'var(--s2)' },
    { status: 'COMPLETED',  label: '✓ Done',   color: 'oklch(0.40 0.14 145)', bg: 'oklch(0.93 0.04 145)' },
    { status: 'CANCELLED',  label: '✕ Cancel', color: 'oklch(0.42 0.18 25)', bg: 'oklch(0.93 0.04 25)' },
  ],
  WAITING_APPROVAL: [
    { status: 'IN_PROGRESS', label: '↩ Resume', color: 'var(--text-1)', bg: 'var(--s2)' },
  ],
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
    accent: 'oklch(0.55 0.10 262)',
    emptyMsg: 'No new tasks',
  },
  {
    id: 'in_progress',
    label: 'In Progress',
    statuses: ['IN_PROGRESS', 'WAITING_APPROVAL'],
    accent: 'oklch(0.50 0.12 70)',
    emptyMsg: 'No active tasks',
  },
  {
    id: 'done',
    label: 'Done',
    statuses: ['COMPLETED', 'CANCELLED'],
    accent: 'oklch(0.42 0.10 145)',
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
  const utColors = UT_COLOR[ut] || UT_COLOR.UT3
  const typeColors = TYPE_COLOR[lt] || { bg: 'var(--s2)', text: 'var(--text-2)' }
  const isNew = task.status === TaskStatus.NOT_START
  const isTerminal = task.status === 'COMPLETED' || task.status === 'CANCELLED'
  const moveButtons = MOVE_BUTTONS[task.status as string] ?? []

  const handleMove = async (e: React.MouseEvent, newStatus: string) => {
    e.stopPropagation()
    if (!onMoveRequest || moving) return
    setMoving(newStatus)
    try { await onMoveRequest(task.tsi_id, newStatus) }
    finally { setMoving(null) }
  }

  return (
    <div
      onClick={onClick}
      style={{
        background: selected ? 'var(--brand-subtle)' : 'var(--s0)',
        border: `1px solid ${selected ? 'var(--brand-light)' : 'var(--border)'}`,
        borderRadius: 8,
        padding: '10px 12px',
        cursor: 'pointer',
        transition: 'box-shadow 0.12s, border-color 0.12s',
        boxShadow: selected ? '0 0 0 2px var(--brand-muted)' : '0 1px 2px oklch(0.18 0.018 89 / 0.04)',
        position: 'relative',
        overflow: 'hidden',
        opacity: moving ? 0.7 : 1,
        flexShrink: 0,
      }}
      onMouseEnter={(e) => {
        if (!selected) (e.currentTarget as HTMLElement).style.boxShadow = '0 2px 8px oklch(0.18 0.018 89 / 0.08)'
      }}
      onMouseLeave={(e) => {
        if (!selected) (e.currentTarget as HTMLElement).style.boxShadow = '0 1px 2px oklch(0.18 0.018 89 / 0.04)'
      }}
    >
      {selected && (
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: 2,
          background: 'var(--brand)',
        }} />
      )}

      {/* Code row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-3)', fontWeight: 600 }}>
            {task.task_code_display || '—'}
          </span>
          {isNew && (
            <span style={{
              fontSize: 8, fontWeight: 700, fontFamily: 'var(--font-mono)',
              color: 'var(--accent)', background: 'var(--accent-muted)',
              padding: '1px 3px', borderRadius: 2, letterSpacing: '0.06em',
            }}>NEW</span>
          )}
        </div>
        <span style={{ fontSize: 12, lineHeight: 1 }}>{countryFlag(task.country)}</span>
      </div>

      {/* Title */}
      <div style={{
        fontSize: 12.5, fontWeight: selected ? 600 : 500,
        color: 'var(--text-0)', lineHeight: 1.3,
        fontFamily: 'var(--font-body)',
        marginBottom: 8,
        display: '-webkit-box',
        WebkitLineClamp: 2,
        WebkitBoxOrient: 'vertical',
        overflow: 'hidden',
      }}>
        {task.title}
      </div>

      {/* Pills + PIC + DDL */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'nowrap' }}>
        <Pill bg={utColors.bg} text={utColors.text}>{ut}</Pill>
        <Pill bg={typeColors.bg} text={typeColors.text}>{TYPE_LABEL[lt] || lt}</Pill>
        <div style={{ flex: 1 }} />
        <PicDot picName={task.pic_name} assignedTo={task.assigned_to} size={16} />
        {task.due_date && (
          <span style={{ flexShrink: 0 }}>
            <DateCountdown dueDate={task.due_date} compact hideOverdue={isTerminal} />
          </span>
        )}
      </div>

      {/* Move buttons — only shown when onMoveRequest is wired and transitions exist */}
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
                padding: '3px 9px', borderRadius: 4, fontSize: 10, fontWeight: 700,
                fontFamily: 'var(--font-mono)', cursor: moving ? 'not-allowed' : 'pointer',
                background: btn.bg, color: btn.color,
                border: 'none', letterSpacing: '0.04em',
                opacity: moving === btn.status ? 0.6 : 1,
                transition: 'opacity 0.12s',
                display: 'inline-flex', alignItems: 'center', gap: 4,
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
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      minWidth: 220,
      flex: '1 1 0',
      background: 'var(--s1)',
      borderRadius: 10,
      overflow: 'hidden',
      border: '1px solid var(--border)',
    }}>
      {/* Column header */}
      <div style={{
        padding: '10px 14px 8px',
        display: 'flex',
        alignItems: 'center',
        gap: 7,
        borderBottom: '2px solid ' + col.accent,
        background: 'var(--s0)',
        flexShrink: 0,
      }}>
        <span style={{
          fontSize: 11, fontWeight: 700, textTransform: 'uppercase',
          letterSpacing: '0.07em', color: 'var(--text-2)',
          fontFamily: 'var(--font-mono)',
        }}>
          {col.label}
        </span>
        <span style={{
          fontSize: 10, fontWeight: 700, fontFamily: 'var(--font-mono)',
          background: tasks.length > 0 ? col.accent : 'var(--border)',
          color: tasks.length > 0 ? '#fff' : 'var(--text-3)',
          padding: '1px 7px', borderRadius: 999,
        }}>
          {tasks.length}
        </span>
      </div>

      {/* Cards */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: 10,
        display: 'flex',
        flexDirection: 'column',
        gap: 7,
      }}>
        {tasks.length === 0 ? (
          <div style={{
            textAlign: 'center', padding: '32px 12px',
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
      gap: 12,
      padding: '14px 16px',
      height: '100%',
      overflowX: 'auto',
      overflowY: 'hidden',
      alignItems: 'stretch',
    }}>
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
