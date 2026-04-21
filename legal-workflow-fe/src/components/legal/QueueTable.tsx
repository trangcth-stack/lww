import type { TSIExtended } from '../../types/lf410'
import { TaskStatus, LegalType, UrgencyLevel } from '../../types/lf410'
import { UrgencyBadge } from '../shared/UrgencyBadge'
import { DateCountdown } from '../shared/DateCountdown'

interface QueueTableProps {
  tasks?: TSIExtended[] | null
  onRowClick?: (task: TSIExtended) => void
}

function legalTypeShort(lt: string): string {
  switch (lt) {
    case LegalType.A_ASSET: return 'A'
    case LegalType.E_ENTITY: return 'E'
    case LegalType.L_LABOR: return 'L'
    default: return lt
  }
}

const TYPE_COLOR: Record<string, string> = {
  A: 'oklch(0.50 0.120 262)',
  E: 'oklch(0.48 0.110 155)',
  L: 'oklch(0.52 0.120 40)',
}

const COL_WIDTHS = ['130px', '1fr', '42px', '108px', '52px', '120px', '80px']
const COLS = ['Mã', 'Tiêu đề', 'Type', 'Độ khẩn', 'L', 'PIC', 'DDL']

export function QueueTable({ tasks: rawTasks, onRowClick }: QueueTableProps) {
  const tasks = rawTasks ?? []

  if (tasks.length === 0) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '64px 0',
        color: 'var(--text-3)',
      }}>
        <div style={{ fontSize: 32, marginBottom: 12, opacity: 0.4 }}>⚖</div>
        <p style={{ margin: 0, fontSize: 14, fontFamily: 'var(--font-body)' }}>Không có task nào</p>
      </div>
    )
  }

  const gridTemplate = COL_WIDTHS.join(' ')

  return (
    <div style={{
      background: 'var(--s0)',
      borderRadius: 10,
      border: '1px solid var(--border)',
      overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: gridTemplate,
        gap: 0,
        padding: '9px 16px',
        background: 'var(--s2)',
        borderBottom: '1px solid var(--border)',
      }}>
        {COLS.map((col) => (
          <div key={col} style={{
            fontSize: 11,
            fontFamily: 'var(--font-mono)',
            fontWeight: 500,
            color: 'var(--text-3)',
            letterSpacing: '0.05em',
            textTransform: 'uppercase',
          }}>
            {col}
          </div>
        ))}
      </div>

      {/* Rows */}
      <div>
        {tasks.map((task, idx) => {
          const isLast = idx === tasks.length - 1
          const typeShort = legalTypeShort(task.legal_type)

          return (
            <div
              key={task.tsi_id}
              data-testid={`task-row-${task.tsi_id}`}
              onClick={() => onRowClick?.(task)}
              style={{
                display: 'grid',
                gridTemplateColumns: gridTemplate,
                gap: 0,
                padding: '10px 16px',
                borderBottom: isLast ? 'none' : '1px solid var(--border)',
                cursor: 'pointer',
                transition: 'background 0.1s',
                alignItems: 'center',
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'var(--brand-subtle)' }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'transparent' }}
            >
              {/* Code */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 12,
                  color: 'var(--text-2)',
                  letterSpacing: '0.01em',
                }}>
                  {task.task_code_display || '—'}
                </span>
                {task.status === TaskStatus.NOT_START && (
                  <span style={{
                    fontSize: 9,
                    fontWeight: 600,
                    fontFamily: 'var(--font-mono)',
                    letterSpacing: '0.06em',
                    color: 'var(--accent)',
                    background: 'var(--accent-muted)',
                    padding: '1px 5px',
                    borderRadius: 3,
                  }}>
                    NEW
                  </span>
                )}
              </div>

              {/* Title */}
              <div
                data-testid={`task-title-${task.tsi_id}`}
                style={{
                  fontSize: 13.5,
                  color: 'var(--text-0)',
                  fontFamily: 'var(--font-body)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  paddingRight: 12,
                }}
              >
                {task.title}
              </div>

              {/* Type */}
              <div data-testid={`task-type-${task.tsi_id}`} style={{ display: 'flex', alignItems: 'center' }}>
                <span style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 11,
                  fontWeight: 600,
                  color: TYPE_COLOR[typeShort] || 'var(--text-2)',
                  letterSpacing: '0.04em',
                }}>
                  {typeShort}
                </span>
              </div>

              {/* Urgency */}
              <div data-testid={`task-ut-${task.tsi_id}`}>
                <UrgencyBadge level={task.urgency_level as UrgencyLevel} />
              </div>

              {/* Complexity */}
              <div data-testid={`task-l-${task.tsi_id}`} style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 12,
                color: 'var(--text-2)',
              }}>
                {task.complexity_level || '—'}
              </div>

              {/* PIC */}
              <div data-testid={`task-pic-${task.tsi_id}`} style={{
                fontSize: 12.5,
                color: task.pic_name ? 'var(--text-1)' : 'var(--text-3)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}>
                {task.pic_name || '—'}
              </div>

              {/* DDL */}
              <div data-testid={`task-ddl-${task.tsi_id}`}>
                {task.due_date ? <DateCountdown dueDate={task.due_date} /> : <span style={{ color: 'var(--text-3)', fontSize: 12 }}>—</span>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
