import type { TSIExtended } from '../../../types/lf410'

type BlockerTask = TSIExtended & { blocker_since?: string; blocker_days?: number }

interface BlockerPanelProps {
  tasks?: BlockerTask[] | null
}

function truncate(text: string | undefined | null, max: number): string {
  if (!text) return ''
  if (text.length <= max) return text
  return text.slice(0, max) + '...'
}

export function BlockerPanel({ tasks: rawTasks }: BlockerPanelProps) {
  const tasks = rawTasks ?? []
  return (
    <div data-testid="blocker-panel" className="border rounded-lg p-4">
      <h3 className="font-semibold text-sm mb-3">Blocker ({tasks.length})</h3>
      {tasks.length === 0 ? (
        <p className="text-gray-500 text-sm">Không có task nào</p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-gray-600 text-left">
              <th className="py-1 px-2">Mã</th>
              <th className="py-1 px-2">Title</th>
              <th className="py-1 px-2">Blocker từ</th>
              <th className="py-1 px-2">Số ngày</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((task) => (
              <tr key={task.tsi_id} className="border-b border-gray-100">
                <td className="py-1 px-2 font-mono text-xs">{task.task_code_display}</td>
                <td className="py-1 px-2">{truncate(task.title, 50)}</td>
                <td className="py-1 px-2">{task.blocker_since || '—'}</td>
                <td
                  className={`py-1 px-2 font-medium ${(task.blocker_days ?? 0) > 2 ? 'text-red-600' : ''}`}
                  data-testid={`blocker-days-${task.tsi_id}`}
                >
                  {task.blocker_days ?? '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
