import { useEffect, useState, useCallback } from 'react'
import { QueueTable } from '../../components/legal/QueueTable'
import { QueueFilters, type FilterParams } from '../../components/legal/QueueFilters'
import { TaskDetailDrawer } from '../../components/legal/TaskDetailDrawer'
import { TaskIngestDialog } from '../../components/legal/TaskIngestDialog'
import { fetchTasks } from '../../api/legalApi'
import type { TSIExtended, IngestTaskResponse } from '../../types/lf410'

export function QueuePage() {
  const [tasks, setTasks] = useState<TSIExtended[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedTask, setSelectedTask] = useState<TSIExtended | null>(null)
  const [ingestOpen, setIngestOpen] = useState(false)

  const loadTasks = useCallback(async (params?: Record<string, string>) => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchTasks(params)
      setTasks(data)
    } catch (e) {
      setError('Không thể tải danh sách task')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadTasks()
  }, [loadTasks])

  const handleFilterChange = useCallback((params: FilterParams) => {
    const queryParams: Record<string, string> = {}
    if (params.status) queryParams.status = params.status
    if (params.urgency) queryParams.urgency_level = params.urgency
    if (params.complexity) queryParams.complexity_level = params.complexity
    if (params.pic) queryParams.assigned_to = params.pic
    if (params.legal_type) queryParams.legal_type = params.legal_type
    if (params.search) queryParams.search = params.search
    loadTasks(queryParams)
  }, [loadTasks])

  const handleRowClick = (task: TSIExtended) => {
    setSelectedTask(task)
  }

  const handleCloseDrawer = () => {
    setSelectedTask(null)
  }

  const handleRefresh = () => {
    loadTasks()
    setSelectedTask(null)
  }

  const handleIngestSuccess = (result: IngestTaskResponse) => {
    setIngestOpen(false)
    loadTasks()
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold">NOWA200 — QUEUE CHÍNH</h1>
        <button
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700"
          data-testid="btn-ingest"
          onClick={() => setIngestOpen(true)}
        >
          + Nhập task mới
        </button>
      </div>

      <QueueFilters onFilterChange={handleFilterChange} />

      {loading && (
        <div data-testid="queue-loading" className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      )}

      {error && (
        <div className="text-red-600 text-center py-4">{error}</div>
      )}

      {!loading && !error && (
        <QueueTable tasks={tasks} onRowClick={handleRowClick} />
      )}

      {selectedTask && (
        <TaskDetailDrawer
          task={selectedTask}
          onClose={handleCloseDrawer}
          onRefresh={handleRefresh}
        />
      )}

      <TaskIngestDialog
        open={ingestOpen}
        onClose={() => setIngestOpen(false)}
        onSuccess={handleIngestSuccess}
      />
    </div>
  )
}
