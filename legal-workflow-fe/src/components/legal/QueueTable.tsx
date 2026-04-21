import type { TSIExtended } from '../../types/lf410'
import { TaskStatus, LegalType, UrgencyLevel } from '../../types/lf410'
import { UrgencyBadge } from '../shared/UrgencyBadge'
import { DateCountdown } from '../shared/DateCountdown'

interface QueueTableProps {
  tasks?: TSIExtended[] | null
  onRowClick?: (task: TSIExtended) => void
}

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  const day = String(d.getDate()).padStart(2, '0')
  const month = String(d.getMonth() + 1).padStart(2, '0')
  return `${day}/${month}`
}

function truncate(text: string, max: number): string {
  if (text.length <= max) return text
  return text.slice(0, max) + '...'
}

function legalTypeShort(lt: string): string {
  switch (lt) {
    case LegalType.A_ASSET: return 'A'
    case LegalType.E_ENTITY: return 'E'
    case LegalType.L_LABOR: return 'L'
    default: return lt
  }
}

export function QueueTable({ tasks: rawTasks, onRowClick }: QueueTableProps) {
  const tasks = rawTasks ?? []
  if (tasks.length === 0) {
    return <div className="text-center text-gray-500 py-8">Không có task nào</div>
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200 text-left text-gray-600">
            <th className="py-2 px-3 font-medium">Mã</th>
            <th className="py-2 px-3 font-medium">Title</th>
            <th className="py-2 px-3 font-medium">Type</th>
            <th className="py-2 px-3 font-medium">UT</th>
            <th className="py-2 px-3 font-medium">L</th>
            <th className="py-2 px-3 font-medium">PIC</th>
            <th className="py-2 px-3 font-medium">DDL</th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => (
            <tr
              key={task.tsi_id}
              data-testid={`task-row-${task.tsi_id}`}
              className="border-b border-gray-100 hover:bg-gray-50 cursor-pointer"
              onClick={() => onRowClick?.(task)}
            >
              <td className="py-2 px-3 font-mono text-xs">
                {task.task_code_display}
                {task.status === TaskStatus.NOT_START && (
                  <span className="ml-1 text-xs bg-blue-100 text-blue-700 px-1 rounded font-bold">NEW</span>
                )}
              </td>
              <td className="py-2 px-3" data-testid={`task-title-${task.tsi_id}`}>
                {truncate(task.title, 50)}
              </td>
              <td className="py-2 px-3" data-testid={`task-type-${task.tsi_id}`}>
                {legalTypeShort(task.legal_type)}
              </td>
              <td className="py-2 px-3" data-testid={`task-ut-${task.tsi_id}`}>
                <UrgencyBadge level={task.urgency_level as UrgencyLevel} />
              </td>
              <td className="py-2 px-3" data-testid={`task-l-${task.tsi_id}`}>
                {task.complexity_level}
              </td>
              <td className="py-2 px-3" data-testid={`task-pic-${task.tsi_id}`}>
                {task.pic_name || '—'}
              </td>
              <td className="py-2 px-3" data-testid={`task-ddl-${task.tsi_id}`}>
                {task.due_date ? <DateCountdown dueDate={task.due_date} /> : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
