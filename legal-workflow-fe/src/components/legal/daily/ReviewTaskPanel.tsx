import type { TSIExtended } from '../../../types/lf410'
import { StatusBadge } from '../../shared/StatusBadge'
import { DateCountdown } from '../../shared/DateCountdown'

interface ReviewTaskPanelProps {
  testId: string
  title: string
  tasks?: TSIExtended[] | null
  showDateCountdown?: boolean
}

function truncate(text: string, max: number): string {
  if (text.length <= max) return text
  return text.slice(0, max) + '...'
}

export function ReviewTaskPanel({ testId, title, tasks: rawTasks, showDateCountdown = false }: ReviewTaskPanelProps) {
  const tasks = rawTasks ?? []
  return (
    <div data-testid={testId} className="border rounded-lg p-4">
      <h3 className="font-semibold text-sm mb-3">{title} ({tasks.length})</h3>
      {tasks.length === 0 ? (
        <p className="text-gray-500 text-sm">Không có task nào</p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-gray-600 text-left">
              <th className="py-1 px-2">Mã</th>
              <th className="py-1 px-2">Title</th>
              <th className="py-1 px-2">PIC</th>
              <th className="py-1 px-2">DDL</th>
              <th className="py-1 px-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((task) => (
              <tr key={task.tsi_id} className="border-b border-gray-100">
                <td className="py-1 px-2 font-mono text-xs">{task.task_code_display}</td>
                <td className="py-1 px-2">{truncate(task.title, 50)}</td>
                <td className="py-1 px-2">{task.pic_name || task.assigned_to || '—'}</td>
                <td className="py-1 px-2">
                  {showDateCountdown && task.due_date ? (
                    <DateCountdown dueDate={task.due_date} />
                  ) : (
                    task.due_date || '—'
                  )}
                </td>
                <td className="py-1 px-2">
                  <StatusBadge status={task.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
