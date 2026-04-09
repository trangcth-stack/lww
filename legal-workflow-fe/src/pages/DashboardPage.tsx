import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'

interface DashboardData {
  summary: { pending: number; in_progress: number; completed: number; overdue: number }
  by_type: { copyright: number; trademark: number; policy: number; contract: number }
  recent_tasks?: { tsi_id: string; tsi_code: string; title: string; type: string; status: string; created_at: string }[]
}

export function DashboardPage() {
  const navigate = useNavigate()
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.get('/api/legal/dashboard')
      .then((res) => { const d = res.data?.data || res.data; setData(d?.summary ? d : null) })
      .catch((err) => setError(err.message || 'Failed to load'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div data-testid="dashboard-page"><div data-testid="loading-state" className="text-gray-500">Loading dashboard...</div></div>
  if (error) return <div data-testid="dashboard-page"><div data-testid="error-state" className="text-red-500">Error: {error}</div></div>

  const goTasks = (q: string) => navigate("/legal/tasks?" + q)

  return (
    <div data-testid="dashboard-page">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Dashboard</h2>
        <span className="text-sm text-gray-500">Total: <strong>{(data?.summary?.pending ?? 0) + (data?.summary?.in_progress ?? 0) + (data?.summary?.completed ?? 0)}</strong> tasks</span>
      </div>

      {/* Summary Cards - Clickable */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div data-testid="card-pending" onClick={() => goTasks("status=PENDING")} className="bg-white rounded-xl shadow-md hover:shadow-lg transition-all cursor-pointer p-5 border-l-4 border-yellow-400 group">
          <p className="text-sm font-medium text-gray-500">Pending</p>
          <p className="text-3xl font-bold mt-1">{data?.summary?.pending ?? 0}</p>
          <p className="text-xs text-blue-500 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">View tasks</p>
        </div>
        <div data-testid="card-in_progress" onClick={() => goTasks("status=IN_PROGRESS")} className="bg-white rounded-xl shadow-md hover:shadow-lg transition-all cursor-pointer p-5 border-l-4 border-blue-400 group">
          <p className="text-sm font-medium text-gray-500">In Progress</p>
          <p className="text-3xl font-bold mt-1">{data?.summary?.in_progress ?? 0}</p>
          <p className="text-xs text-blue-500 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">View tasks</p>
        </div>
        <div data-testid="card-completed" onClick={() => goTasks("status=COMPLETED")} className="bg-white rounded-xl shadow-md hover:shadow-lg transition-all cursor-pointer p-5 border-l-4 border-green-400 group">
          <p className="text-sm font-medium text-gray-500">Completed</p>
          <p className="text-3xl font-bold mt-1">{data?.summary?.completed ?? 0}</p>
          <p className="text-xs text-blue-500 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">View tasks</p>
        </div>
        <div data-testid="card-overdue" onClick={() => goTasks("status=OVERDUE")} className="bg-white rounded-xl shadow-md hover:shadow-lg transition-all cursor-pointer p-5 border-l-4 border-red-400 group">
          <p className="text-sm font-medium text-gray-500">Overdue</p>
          <p className="text-3xl font-bold mt-1">{data?.summary?.overdue ?? 0}</p>
          <p className="text-xs text-blue-500 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">View tasks</p>
        </div>
      </div>

      {/* By Type - Clickable */}
      <div data-testid="by-type-section">
        <h3 className="text-lg font-semibold mb-4">By Type</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div onClick={() => goTasks("type_l1=COPYRIGHT")} className="bg-white rounded-xl shadow hover:shadow-md transition-all cursor-pointer p-5 border-l-4 border-purple-400 group">
            <h4 className="text-sm font-medium text-gray-500">Copyright</h4>
            <p className="text-xl font-bold">{data?.by_type?.copyright ?? 0}</p>
            <p className="text-xs text-blue-500 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">View all</p>
          </div>
          <div onClick={() => goTasks("type_l1=TRADEMARK")} className="bg-white rounded-xl shadow hover:shadow-md transition-all cursor-pointer p-5 border-l-4 border-indigo-400 group">
            <h4 className="text-sm font-medium text-gray-500">Trademark</h4>
            <p className="text-xl font-bold">{data?.by_type?.trademark ?? 0}</p>
            <p className="text-xs text-blue-500 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">View all</p>
          </div>
          <div onClick={() => goTasks("type_l1=POLICY")} className="bg-white rounded-xl shadow hover:shadow-md transition-all cursor-pointer p-5 border-l-4 border-teal-400 group">
            <h4 className="text-sm font-medium text-gray-500">Policy</h4>
            <p className="text-xl font-bold">{data?.by_type?.policy ?? 0}</p>
            <p className="text-xs text-blue-500 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">View all</p>
          </div>
          <div onClick={() => goTasks("type_l1=CONTRACT")} className="bg-white rounded-xl shadow hover:shadow-md transition-all cursor-pointer p-5 border-l-4 border-orange-400 group">
            <h4 className="text-sm font-medium text-gray-500">Contract</h4>
            <p className="text-xl font-bold">{data?.by_type?.contract ?? 0}</p>
            <p className="text-xs text-blue-500 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">View all</p>
          </div>
        </div>
      </div>

      {/* Recent Tasks */}
      {data?.recent_tasks && data.recent_tasks.length > 0 && (
        <div className="mt-8">
          <h3 className="text-lg font-semibold mb-4">Recent Tasks</h3>
          <div className="bg-white rounded-xl shadow overflow-hidden">
            <table className="w-full text-sm">
              <thead><tr className="bg-gray-50 border-b"><th className="text-left p-3">Code</th><th className="text-left p-3">Title</th><th className="text-left p-3">Type</th><th className="text-left p-3">Status</th></tr></thead>
              <tbody>
                {data.recent_tasks.map((t) => (
                  <tr key={t.tsi_id} className="border-b hover:bg-gray-50 cursor-pointer" onClick={() => navigate('/legal/tasks/' + t.tsi_id)}>
                    <td className="p-3 font-mono text-xs">{t.tsi_code}</td>
                    <td className="p-3">{t.title}</td>
                    <td className="p-3 text-gray-500">{t.type}</td>
                    <td className="p-3"><span className={'px-2 py-0.5 rounded text-xs font-medium ' + (t.status === 'APPROVED' ? 'bg-green-100 text-green-800' : t.status === 'REJECTED' ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-800')}>{t.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
