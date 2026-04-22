import type { TSIExtended } from '../../../types/lf410'

interface SectionTaskTableProps {
  testId: string
  title: string
  tasks?: TSIExtended[] | null
  emptyMessage?: string
}

export function SectionTaskTable({ testId, title, tasks: rawTasks, emptyMessage = 'Không có task' }: SectionTaskTableProps) {
  const tasks = rawTasks ?? []
  return (
    <div data-testid={testId}>
      <h3 className="font-semibold text-sm mb-2">{title}</h3>
      {tasks.length === 0 ? (
        <p className="text-gray-500 text-sm">{emptyMessage}</p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-gray-600 text-left">
              <th className="py-1 px-2">Mã</th>
              <th className="py-1 px-2">Title</th>
              <th className="py-1 px-2">PIC</th>
              <th className="py-1 px-2">DDL</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((task) => (
              <tr key={task.tsi_id} className="border-b border-gray-100">
                <td className="py-1 px-2 font-mono text-xs">{task.task_code_display}</td>
                <td className="py-1 px-2">{task.title}</td>
                <td className="py-1 px-2">{task.pic_name || '—'}</td>
                <td className="py-1 px-2">{task.due_date || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
