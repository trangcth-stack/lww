import React from 'react'
import type { TSIExtended } from '../../types/lf410'
import { TaskStatus } from '../../types/lf410'
import { DateCountdown } from '../shared/DateCountdown'

interface QueueTableProps {
  tasks?: TSIExtended[] | null
  onRowClick?: (task: TSIExtended) => void
  selectedTaskId?: string
}

// --- Country flag ---
const COUNTRY_FLAG: Record<string, string> = {
  VN: '🇻🇳', US: '🇺🇸', SG: '🇸🇬', JP: '🇯🇵', KR: '🇰🇷',
  CROSS: '🌐', FOUNDER: '🏢', ANY: '🌐',
}

function countryFlag(c?: string | null) {
  if (!c) return '🌐'
  return COUNTRY_FLAG[c] || '🌐'
}

// --- Legal type pill ---
const TYPE_LABEL: Record<string, string> = {
  A_ASSET: 'IP', E_ENTITY: 'Entity', L_LABOR: 'Labor',
}
const TYPE_COLOR: Record<string, { bg: string; text: string }> = {
  A_ASSET: { bg: 'var(--type-ip-bg)',     text: 'var(--type-ip-text)' },
  E_ENTITY: { bg: 'var(--type-entity-bg)', text: 'var(--type-entity-text)' },
  L_LABOR: { bg: 'var(--type-labor-bg)',  text: 'var(--type-labor-text)' },
}
const UT_COLOR: Record<string, { bg: string; text: string }> = {
  UT1: { bg: 'var(--ut1-bg)', text: 'var(--ut1-text)' },
  UT2: { bg: 'var(--ut2-bg)', text: 'var(--ut2-text)' },
  UT3: { bg: 'var(--ut3-bg)', text: 'var(--ut3-text)' },
}

// --- PIC avatar ---
const PIC_COLORS: Record<string, string> = {
  LyNT:     'oklch(0.68 0.17 330)',
  TrangCTH: 'oklch(0.65 0.16 280)',
  LinhDK:   'oklch(0.60 0.14 145)',
  LinhNK:   'oklch(0.68 0.16 55)',
  LinhLNP:  'oklch(0.62 0.15 220)',
  TiepTA:   'oklch(0.58 0.14 145)',
  TrungNV:  'oklch(0.62 0.13 100)',
  HuongLT:  'oklch(0.68 0.14 60)',
  MinhPT:   'oklch(0.65 0.14 195)',
  LanNTH:   'oklch(0.65 0.15 310)',
  DucNH:    'oklch(0.60 0.12 20)',
}

function picInitials(name?: string | null): string {
  if (!name) return '?'
  const words = name.trim().split(/\s+/)
  if (words.length === 1) return words[0].substring(0, 2).toUpperCase()
  return (words[0][0] + words[words.length - 1][0]).toUpperCase()
}

function picColor(assignedTo?: string | null): string {
  if (!assignedTo) return 'oklch(0.55 0.08 240)'
  return PIC_COLORS[assignedTo] || 'oklch(0.60 0.12 240)'
}

function PicDot({ picName, assignedTo, size = 20 }: { picName?: string | null; assignedTo?: string | null; size?: number }) {
  const initials = picInitials(picName)
  const color = picColor(assignedTo)
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%',
      background: color, color: '#fff',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size * 0.42, fontWeight: 700,
      fontFamily: 'var(--font-display)', flexShrink: 0,
      letterSpacing: '-0.02em',
    }}>
      {initials}
    </div>
  )
}

function Pill({ children, bg, text }: { children: React.ReactNode; bg: string; text: string }) {
  return (
    <span style={{
      fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 4,
      background: bg, color: text, letterSpacing: '0.3px',
      fontFamily: 'var(--font-mono)',
      whiteSpace: 'nowrap', flexShrink: 0,
    }}>
      {children}
    </span>
  )
}

// --- Group logic ---
type Group = { label: string; icon: string; tasks: TSIExtended[] }

function groupTasks(tasks: TSIExtended[]): Group[] {
  const critical: TSIExtended[] = []
  const inProgress: TSIExtended[] = []
  const notStarted: TSIExtended[] = []
  const done: TSIExtended[] = []

  for (const t of tasks) {
    const s = t.status as string
    const u = t.urgency_level as string
    if ((s === 'IN_PROGRESS' || s === 'WAITING_APPROVAL') && u === 'UT1') {
      critical.push(t)
    } else if (s === 'IN_PROGRESS' || s === 'WAITING_APPROVAL') {
      inProgress.push(t)
    } else if (s === 'NOT_START') {
      notStarted.push(t)
    } else {
      done.push(t)
    }
  }

  const groups: Group[] = []
  if (critical.length) groups.push({ label: 'Critical', icon: '🚨', tasks: critical })
  if (inProgress.length) groups.push({ label: 'In Progress', icon: '⚡', tasks: inProgress })
  if (notStarted.length) groups.push({ label: 'Not Started', icon: '○', tasks: notStarted })
  if (done.length) groups.push({ label: 'Completed', icon: '✓', tasks: done })
  return groups
}

function GroupHeader({ icon, label, count }: { icon: string; label: string; count: number }) {
  return (
    <div style={{
      padding: '9px 20px 7px',
      fontSize: 10, fontWeight: 700, textTransform: 'uppercase',
      letterSpacing: '0.08em', color: 'var(--text-3)',
      fontFamily: 'var(--font-mono)',
      background: 'var(--s2)',
      borderBottom: '1px solid var(--border)',
      display: 'flex', alignItems: 'center', gap: 8,
      position: 'sticky', top: 0, zIndex: 1,
    }}>
      <span>{icon}</span>
      <span>{label}</span>
      <span style={{
        background: 'var(--border)', color: 'var(--text-2)',
        padding: '1px 7px', borderRadius: 999, fontSize: 10,
      }}>
        {count}
      </span>
    </div>
  )
}

function TaskRow({ task, selected, onClick }: { task: TSIExtended; selected: boolean; onClick: () => void }) {
  const ut = task.urgency_level as string
  const lt = task.legal_type as string
  const cx = task.complexity_level as string
  const utColors = UT_COLOR[ut] || UT_COLOR.UT3
  const typeColors = TYPE_COLOR[lt] || { bg: 'var(--s2)', text: 'var(--text-2)' }
  const isTerminal = task.status === TaskStatus.COMPLETED || task.status === TaskStatus.CANCELLED
  const isUT1 = ut === 'UT1'

  const bgDefault = isUT1 ? 'var(--ut1-bg)' : 'transparent'

  return (
    <div
      data-testid={`task-row-${task.tsi_id}`}
      onClick={onClick}
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      aria-label={`${task.task_code_display || 'Task'}: ${task.title}`}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick() } }}
      className="queue-task-row"
      style={{
        padding: '11px 20px 10px',
        borderBottom: '1px solid var(--border)',
        cursor: 'pointer',
        transition: 'background 0.12s',
        background: selected ? 'var(--brand-subtle)' : bgDefault,
        outline: 'none',
      }}
      onMouseEnter={(e) => { if (!selected) (e.currentTarget as HTMLElement).style.background = 'var(--s2)' }}
      onMouseLeave={(e) => { if (!selected) (e.currentTarget as HTMLElement).style.background = bgDefault }}
    >
      {/* Row 1: type pill + code + NEW badge | country flag */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
          <Pill bg={typeColors.bg} text={typeColors.text}>{TYPE_LABEL[lt] || lt}</Pill>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-3)', fontWeight: 500, flexShrink: 0 }}>
            {task.task_code_display || '—'}
          </span>
          {(task.status === TaskStatus.NOT_START) && (
            <span style={{
              fontSize: 9, fontWeight: 700, fontFamily: 'var(--font-mono)', letterSpacing: '0.06em',
              color: 'var(--accent)', background: 'var(--accent-muted)',
              padding: '1px 4px', borderRadius: 3, flexShrink: 0,
            }}>NEW</span>
          )}
        </div>
        <span style={{ fontSize: 14, lineHeight: 1, flexShrink: 0, marginLeft: 8 }}>{countryFlag(task.country)}</span>
      </div>

      {/* Row 2: title — 2-line clamp, wraps for context */}
      <div
        data-testid={`task-title-${task.tsi_id}`}
        style={{
          fontSize: 13.5, fontWeight: selected ? 600 : 500,
          color: 'var(--text-0)', lineHeight: 1.4,
          fontFamily: 'var(--font-body)',
          marginBottom: 8, letterSpacing: '-0.005em',
          overflow: 'hidden',
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical' as const,
        }}
      >
        {task.title}
      </div>

      {/* Row 3: urgency + complexity | PIC + deadline */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'nowrap' }}>
        <Pill bg={utColors.bg} text={utColors.text}>{ut}</Pill>
        <Pill bg="var(--s2)" text="var(--text-2)">{cx}</Pill>

        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 5 }}>
          <PicDot picName={task.pic_name} assignedTo={task.assigned_to} size={18} />
          <span style={{
            fontSize: 11, color: 'var(--text-2)', whiteSpace: 'nowrap',
            maxWidth: 72, overflow: 'hidden', textOverflow: 'ellipsis',
          }}>
            {task.pic_name || '—'}
          </span>
        </div>

        {task.due_date && (
          <span data-testid={`task-ddl-${task.tsi_id}`}>
            <DateCountdown dueDate={task.due_date} compact hideOverdue={isTerminal} />
          </span>
        )}
      </div>
    </div>
  )
}

// --- Skeleton loader ---
export function QueueSkeleton() {
  return (
    <div data-testid="queue-skeleton">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} style={{ padding: '11px 20px 10px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
            <div style={{ display: 'flex', gap: 6 }}>
              <div style={{ width: 36, height: 16, borderRadius: 4, background: 'var(--s3)', animation: 'shimmer 1.5s infinite' }} />
              <div style={{ width: 44, height: 11, borderRadius: 3, background: 'var(--s3)', animation: 'shimmer 1.5s infinite', alignSelf: 'center' }} />
            </div>
            <div style={{ width: 20, height: 14, borderRadius: 3, background: 'var(--s3)', animation: 'shimmer 1.5s infinite' }} />
          </div>
          <div style={{ width: '80%', height: 13, borderRadius: 4, marginBottom: 4, background: 'var(--s3)', animation: 'shimmer 1.5s infinite' }} />
          <div style={{ width: '55%', height: 13, borderRadius: 4, marginBottom: 8, background: 'var(--s3)', animation: 'shimmer 1.5s infinite' }} />
          <div style={{ display: 'flex', gap: 6 }}>
            <div style={{ width: 30, height: 16, borderRadius: 4, background: 'var(--s3)', animation: 'shimmer 1.5s infinite' }} />
            <div style={{ width: 24, height: 16, borderRadius: 4, background: 'var(--s3)', animation: 'shimmer 1.5s infinite' }} />
          </div>
        </div>
      ))}
      <style>{`@keyframes shimmer{0%{opacity:1}50%{opacity:0.4}100%{opacity:1}}`}</style>
    </div>
  )
}

export function QueueTable({ tasks: rawTasks, onRowClick, selectedTaskId }: QueueTableProps) {
  const tasks = rawTasks ?? []

  if (tasks.length === 0) {
    return null
  }

  const groups = groupTasks(tasks)

  return (
    <div role="list" aria-label="Task queue">
      <style>{`
        .queue-task-row:focus-visible {
          outline: 2px solid var(--brand);
          outline-offset: -2px;
        }
      `}</style>
      {groups.map((group) => (
        <div key={group.label} role="group" aria-label={group.label}>
          <GroupHeader icon={group.icon} label={group.label} count={group.tasks.length} />
          {group.tasks.map((task) => (
            <TaskRow
              key={task.tsi_id}
              task={task}
              selected={task.tsi_id === selectedTaskId}
              onClick={() => onRowClick?.(task)}
            />
          ))}
        </div>
      ))}
    </div>
  )
}

export { PicDot, picColor, picInitials }
