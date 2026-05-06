import { create } from 'zustand'
import api from '../services/api'

interface TasksStore {
  tasks: any[]
  lastFetch: number
  isLoading: boolean
  fetchTasks: () => Promise<void>
  invalidate: () => void
  updateTask: (tsiId: string, updates: Partial<any>) => void
}

export const useTasksStore = create<TasksStore>((set, get) => ({
  tasks: [],
  lastFetch: 0,
  isLoading: false,

  fetchTasks: async () => {
    const now = Date.now()
    if (now - get().lastFetch < 30000 && get().tasks.length > 0) return

    set({ isLoading: true })
    try {
      const res = await api.get('/api/legal/my-tasks?page=1&page_size=100')
      const items = res.data?.data?.items || res.data?.items || []
      const sorted = [...items].sort((a: any, b: any) => {
        const da = a.created_at || a.tsi_created_at || a.tsi_code || ''
        const db = b.created_at || b.tsi_created_at || b.tsi_code || ''
        return String(db).localeCompare(String(da))
      })
      set({ tasks: sorted, lastFetch: now, isLoading: false })
      localStorage.removeItem('lww_dashboard_cache')
    } catch {
      set({ isLoading: false })
    }
  },

  invalidate: () => {
    set({ lastFetch: 0 })
    localStorage.removeItem('lww_dashboard_cache')
  },

  updateTask: (tsiId: string, updates: any) => {
    set(state => ({
      tasks: state.tasks.map(t =>
        (t.tsi_id === tsiId || t.id === tsiId) ? { ...t, ...updates } : t
      )
    }))
  }
}))
