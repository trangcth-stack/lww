import React, { useState } from 'react'
import type { TSIExtended } from '../../types/lf410'
import { TaskStatus } from '../../types/lf410'
import { StatusBadge } from '../shared/StatusBadge'
import { UrgencyBadge } from '../shared/UrgencyBadge'
import { ComplexityBadge } from '../shared/ComplexityBadge'
import { AutoAssignPreview } from './AutoAssignPreview'
import { AssignmentPanel } from './AssignmentPanel'
import { TodoListBreakdown } from './TodoListBreakdown'
import { StatusUpdateDialog } from './StatusUpdateDialog'
import { EscalationButton } from './EscalationButton'
import { DoneChecklist } from './DoneChecklist'
import { StatusTimeline } from './StatusTimeline'
import { useAuthStore } from '../../stores/auth.store'

interface TaskDetailDrawerProps {
  task: TSIExtended
  onClose: () => void
  onRefresh: () => void
}

const sectionLabel: React.CSSProperties = {
  fontSize: 10.5,
  fontFamily: 'var(--font-mono)',
  fontWeight: 600,
  color: 'var(--text-3)',
  letterSpacing: '0.07em',
  textTransform: 'uppercase',
  margin: '0 0 8px',
}

export function TaskDetailDrawer({ task, onClose, onRefresh }: TaskDetailDrawerProps) {
  const user = useAuthStore((s) => s.user)
  const [refreshKey, setRefreshKey] = useState(0)

  const userRole = user?.role_legal || ''
  const isManager = userRole === 'LEGAL_MANAGER' || userRole === 'Approver'
  const isPic = task.assigned_to === user?.emp_code
  const isNotStart = task.status === TaskStatus.NOT_START
  const isInProgress = task.status === TaskStatus.IN_PROGRESS

  const handleActionDone = () => {
    setRefreshKey((k) => k + 1)
    onRefresh()
  }

  return (
    <div
      data-testid="task-detail-drawer"
      style={{
        position: 'fixed',
        top: 0, right: 0, bottom: 0,
        width: 480,
        background: 'var(--s0)',
        boxShadow: '-4px 0 40px oklch(0.10 0.010 89 / 0.10)',
        zIndex: 40,
        overflowY: 'auto',
      }}
    >
      {/* Backdrop */}
      <div
        style={{ position: 'fixed', inset: 0, background: 'oklch(0.10 0.010 89 / 0.18)', zIndex: -1 }}
        onClick={onClose}
      />

      {/* Header */}
      <div style={{
        padding: '16px 20px',
        borderBottom: '1px solid var(--border)',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        background: 'var(--s0)',
        zIndex: 10,
        gap: 12,
      }}>
        <div style={{ minWidth: 0 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-3)', letterSpacing: '0.04em' }}>
            {task.task_code_display}
          </span>
          <h2
            data-testid="drawer-title"
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 16,
              fontWeight: 700,
              color: 'var(--text-0)',
              margin: '2px 0 0',
              lineHeight: 1.3,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {task.title}
          </h2>
        </div>
        <button
          data-testid="btn-close-drawer"
          onClick={onClose}
          style={{
            flexShrink: 0,
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: 'var(--text-3)',
            fontSize: 18,
            lineHeight: 1,
            padding: '4px 6px',
            borderRadius: 4,
            transition: 'color 0.1s',
          }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = 'var(--text-0)' }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = 'var(--text-3)' }}
        >
          ✕
        </button>
      </div>

      <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Badges */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <StatusBadge status={task.status} />
          {task.urgency_level && <UrgencyBadge level={task.urgency_level as any} />}
          {task.complexity_level && <ComplexityBadge level={task.complexity_level as any} />}
        </div>

        {/* Description */}
        {task.description && (
          <div>
            <p style={sectionLabel}>Mô tả</p>
            <p style={{ fontSize: 13.5, color: 'var(--text-1)', lineHeight: 1.65, margin: 0 }}>{task.description}</p>
          </div>
        )}

        {/* Goal */}
        {task.goal && (
          <div>
            <p style={sectionLabel}>Mục tiêu</p>
            <p style={{ fontSize: 13.5, color: 'var(--text-1)', lineHeight: 1.65, margin: 0 }}>{task.goal}</p>
          </div>
        )}

        {/* Info grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '12px 16px',
          background: 'var(--s2)',
          borderRadius: 8,
          padding: '14px 16px',
        }}>
          {[
            { label: 'PIC', value: task.pic_name || '—' },
            { label: 'Due', value: task.due_date || '—' },
            { label: 'Type', value: task.legal_type },
            { label: 'Channel', value: task.request_channel },
          ].map(({ label, value }) => (
            <div key={label}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-3)' }}>{label}</div>
              <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-1)', marginTop: 2 }}>{value}</div>
            </div>
          ))}
          {task.drive_link && (
            <div style={{ gridColumn: '1 / -1' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-3)' }}>Drive</div>
              <a
                href={task.drive_link}
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontSize: 12, color: 'var(--accent)', textDecoration: 'underline', wordBreak: 'break-all', marginTop: 2, display: 'block' }}
              >
                {task.drive_link}
              </a>
            </div>
          )}
        </div>

        {/* Auto-assign preview */}
        {isNotStart && (
          <div data-testid="section-auto-assign">
            <p style={sectionLabel}>Gợi ý phân công tự động</p>
            <AutoAssignPreview tsiId={task.tsi_id} />
          </div>
        )}

        {/* Assignment panel */}
        {isNotStart && isManager && (
          <div data-testid="section-assignment">
            <p style={sectionLabel}>Phân công</p>
            <AssignmentPanel
              tsiId={task.tsi_id}
              status={task.status as TaskStatus}
              onAssigned={handleActionDone}
              currentUserRole={userRole}
            />
          </div>
        )}

        {/* Todo list */}
        {task.todo_list && task.todo_list.length > 0 && (
          <div data-testid="section-todo">
            <p style={sectionLabel}>Todo List</p>
            <TodoListBreakdown
              tsiId={task.tsi_id}
              todoList={task.todo_list}
              userRole={isManager ? 'LEGAL_MANAGER' : userRole}
              isPic={isPic}
            />
          </div>
        )}

        {/* Status update */}
        {isInProgress && (isPic || isManager) && (
          <div data-testid="section-status-update">
            <StatusUpdateDialog
              tsiId={task.tsi_id}
              status={task.status}
              onUpdated={handleActionDone}
            />
          </div>
        )}

        {/* Escalation */}
        {isInProgress && (
          <div data-testid="section-escalation">
            <EscalationButton
              tsiId={task.tsi_id}
              status={task.status as TaskStatus}
              onEscalated={handleActionDone}
            />
          </div>
        )}

        {/* Done checklist */}
        {isInProgress && (isPic || isManager) && (
          <div data-testid="section-done">
            <p style={sectionLabel}>Hoàn thành task</p>
            <DoneChecklist
              tsiId={task.tsi_id}
              status={task.status as TaskStatus}
              onDone={handleActionDone}
            />
          </div>
        )}

        {/* Timeline */}
        <div data-testid="section-timeline">
          <p style={sectionLabel}>Lịch sử hoạt động</p>
          <StatusTimeline tsiId={task.tsi_id} refreshKey={refreshKey} />
        </div>
      </div>
    </div>
  )
}
