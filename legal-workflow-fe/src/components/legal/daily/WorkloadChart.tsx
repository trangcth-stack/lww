import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'

interface WorkloadItem {
  emp_id: string
  emp_name: string
  task_count: number
}

interface WorkloadChartProps {
  workload?: WorkloadItem[] | null
}

export function WorkloadChart({ workload: rawWorkload }: WorkloadChartProps) {
  const workload = rawWorkload ?? []
  if (workload.length === 0) {
    return (
      <div data-testid="workload-chart" className="border rounded-lg p-4">
        <h3 className="font-semibold text-sm mb-3">Workload</h3>
        <p className="text-gray-500 text-sm">Không có dữ liệu workload</p>
      </div>
    )
  }
  return (
    <div data-testid="workload-chart" className="border rounded-lg p-4">
      <h3 className="font-semibold text-sm mb-3">Workload</h3>
      <ResponsiveContainer width="100%" height={Math.max(200, workload.length * 40)}>
        <BarChart data={workload} layout="vertical" margin={{ left: 80 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis type="number" dataKey="task_count" />
          <YAxis type="category" dataKey="emp_name" />
          <Tooltip />
          <Bar dataKey="task_count" fill="#3b82f6" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
