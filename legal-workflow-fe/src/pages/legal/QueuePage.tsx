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
    } catch {
      setError('Không thể tải danh sách task')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadTasks() }, [loadTasks])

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

  const handleRefresh = () => { loadTasks(); setSelectedTask(null) }
  const handleIngestSuccess = (_result: IngestTaskResponse) => { setIngestOpen(false); loadTasks() }

  return (
    <div style={{ padding: '28px 32px', minHeight: '100vh' }}>
      {/* Page header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{
            fontFamily: 'var(--font-display)',
            fontSize: 22,
            fontWeight: 700,
            color: 'var(--text-0)',
            letterSpacing: '-0.02em',
            margin: 0,
          }}>
            NOWA200 Queue
          </h1>
          <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--text-3)', fontFamily: 'var(--font-body)' }}>
            {loading ? '…' : `${tasks.length} task`}
          </p>
        </div>
        <button
          data-testid="btn-ingest"
          onClick={() => setIngestOpen(true)}
          style={{
            padding: '8px 16px',
            borderRadius: 7,
            fontSize: 13,
            fontWeight: 500,
            fontFamily: 'var(--font-body)',
            background: 'var(--brand)',
            color: '#fff',
            border: 'none',
            cursor: 'pointer',
            letterSpacing: '-0.01em',
            transition: 'opacity 0.12s',
          }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.opacity = '0.88' }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.opacity = '1' }}
        >
          + Nhập task mới
        </button>
      </div>

      <QueueFilters onFilterChange={handleFilterChange} />

      {loading && (
        <div data-testid="queue-loading" style={{ display: 'flex', justifyContent: 'center', padding: '48px 0' }}>
          <div style={{
            width: 28,
            height: 28,
            borderRadius: '50%',
            border: '2.5px solid var(--border)',
            borderTopColor: 'var(--brand)',
            animation: 'spin 0.8s linear infinite',
          }} />
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      )}

      {error && (
        <div style={{
          padding: '12px 16px',
          borderRadius: 8,
          background: 'var(--ut1-bg)',
          color: 'var(--ut1-text)',
          fontSize: 13,
          marginTop: 12,
        }}>
          {error}
        </div>
      )}

      {!loading && !error && (
        <QueueTable tasks={tasks} onRowClick={setSelectedTask} />
      )}

      {selectedTask && (
        <TaskDetailDrawer task={selectedTask} onClose={() => setSelectedTask(null)} onRefresh={handleRefresh} />
      )}

      <TaskIngestDialog open={ingestOpen} onClose={() => setIngestOpen(false)} onSuccess={handleIngestSuccess} />
    </div>
  )
}
