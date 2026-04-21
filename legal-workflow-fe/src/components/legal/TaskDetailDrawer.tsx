import { useState } from 'react'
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
    <div data-testid="task-detail-drawer" className="fixed inset-y-0 right-0 w-[480px] bg-white shadow-xl z-40 overflow-y-auto">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/20 z-[-1]" onClick={onClose} />

      {/* Header */}
      <div className="p-4 border-b flex items-center justify-between sticky top-0 bg-white z-10">
        <div>
          <span className="text-xs font-mono text-gray-500">{task.task_code_display}</span>
          <h2 data-testid="drawer-title" className="font-bold text-lg">{task.title}</h2>
        </div>
        <button
          data-testid="btn-close-drawer"
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 text-xl"
        >
          ✕
        </button>
      </div>

      <div className="p-4 space-y-5">
        {/* Status + badges */}
        <div className="flex items-center gap-3 flex-wrap">
          <StatusBadge status={task.status} />
          {task.urgency_level && <UrgencyBadge level={task.urgency_level as any} />}
          {task.complexity_level && <ComplexityBadge level={task.complexity_level as any} />}
        </div>

        {/* Description & Goal */}
        {task.description && (
          <div>
            <span className="text-sm font-medium text-gray-500">Mô tả:</span>
            <p className="text-sm mt-1">{task.description}</p>
          </div>
        )}
        {task.goal && (
          <div>
            <span className="text-sm font-medium text-gray-500">Mục tiêu:</span>
            <p className="text-sm mt-1">{task.goal}</p>
          </div>
        )}

        {/* Info grid */}
        <div className="grid grid-cols-2 gap-3 text-sm bg-gray-50 rounded-lg p-3">
          <div>
            <span className="text-gray-500">PIC:</span>
            <span className="ml-1 font-medium">{task.pic_name || '—'}</span>
          </div>
          <div>
            <span className="text-gray-500">Due:</span>
            <span className="ml-1 font-medium">{task.due_date || '—'}</span>
          </div>
          <div>
            <span className="text-gray-500">Type:</span>
            <span className="ml-1 font-medium">{task.legal_type}</span>
          </div>
          <div>
            <span className="text-gray-500">Channel:</span>
            <span className="ml-1 font-medium">{task.request_channel}</span>
          </div>
          {task.drive_link && (
            <div className="col-span-2">
              <span className="text-gray-500">Drive:</span>
              <a href={task.drive_link} target="_blank" rel="noopener noreferrer" className="ml-1 text-blue-600 underline text-xs truncate">
                {task.drive_link}
              </a>
            </div>
          )}
        </div>

        {/* --- AP §7.2 Layout order --- */}

        {/* 1. AutoAssign Preview — visible for NOT_START tasks */}
        {isNotStart && (
          <div data-testid="section-auto-assign">
            <h3 className="text-sm font-semibold text-gray-700 mb-2">Gợi ý phân công tự động</h3>
            <AutoAssignPreview tsiId={task.tsi_id} />
          </div>
        )}

        {/* 2. AssignmentPanel — visible for NOT_START, manager only */}
        {isNotStart && isManager && (
          <div data-testid="section-assignment">
            <h3 className="text-sm font-semibold text-gray-700 mb-2">Phân công</h3>
            <AssignmentPanel
              tsiId={task.tsi_id}
              status={task.status as TaskStatus}
              onAssigned={handleActionDone}
              currentUserRole={userRole}
            />
          </div>
        )}

        {/* 3. TodoListBreakdown — visible when todo_list exists */}
        {task.todo_list && task.todo_list.length > 0 && (
          <div data-testid="section-todo">
            <h3 className="text-sm font-semibold text-gray-700 mb-2">Todo List</h3>
            <TodoListBreakdown
              tsiId={task.tsi_id}
              todoList={task.todo_list}
              userRole={isManager ? 'LEGAL_MANAGER' : userRole}
              isPic={isPic}
            />
          </div>
        )}

        {/* 4. StatusUpdate button — visible for IN_PROGRESS, PIC or manager */}
        {isInProgress && (isPic || isManager) && (
          <div data-testid="section-status-update">
            <StatusUpdateDialog
              tsiId={task.tsi_id}
              status={task.status}
              onUpdated={handleActionDone}
            />
          </div>
        )}

        {/* 5. EscalationButton — visible for IN_PROGRESS */}
        {isInProgress && (
          <div data-testid="section-escalation">
            <EscalationButton
              tsiId={task.tsi_id}
              status={task.status as TaskStatus}
              onEscalated={handleActionDone}
            />
          </div>
        )}

        {/* 6. DoneChecklist — visible for IN_PROGRESS, PIC */}
        {isInProgress && (isPic || isManager) && (
          <div data-testid="section-done">
            <h3 className="text-sm font-semibold text-gray-700 mb-2">Hoàn thành task</h3>
            <DoneChecklist
              tsiId={task.tsi_id}
              status={task.status as TaskStatus}
              onDone={handleActionDone}
            />
          </div>
        )}

        {/* 7. StatusTimeline — always visible */}
        <div data-testid="section-timeline">
          <h3 className="text-sm font-semibold text-gray-700 mb-2">Lịch sử hoạt động</h3>
          <StatusTimeline tsiId={task.tsi_id} refreshKey={refreshKey} />
        </div>
      </div>
    </div>
  )
}
