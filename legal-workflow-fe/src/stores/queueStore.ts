import { create } from 'zustand'

interface QueueFilters {
  status: string
  urgency: string
  complexity: string
  pic: string
  legalType: string
  search: string
}

interface QueueState {
  filters: QueueFilters
  selectedTaskIds: string[]
  loading: boolean
  setFilter: (key: keyof QueueFilters, value: string) => void
  resetFilters: () => void
  toggleTaskSelection: (id: string) => void
  selectAllTasks: (ids: string[]) => void
  clearSelection: () => void
  getFilterParams: () => Record<string, string>
}

const initialFilters: QueueFilters = {
  status: 'ALL',
  urgency: 'ALL',
  complexity: 'ALL',
  pic: 'ALL',
  legalType: 'ALL',
  search: '',
}

export const useQueueStore = create<QueueState>()((set, get) => ({
  filters: { ...initialFilters },
  selectedTaskIds: [],
  loading: false,

  setFilter: (key, value) =>
    set((state) => ({ filters: { ...state.filters, [key]: value } })),

  resetFilters: () => set({ filters: { ...initialFilters } }),

  toggleTaskSelection: (id) =>
    set((state) => ({
      selectedTaskIds: state.selectedTaskIds.includes(id)
        ? state.selectedTaskIds.filter((i) => i !== id)
        : [...state.selectedTaskIds, id],
    })),

  selectAllTasks: (ids) => set({ selectedTaskIds: ids }),

  clearSelection: () => set({ selectedTaskIds: [] }),

  getFilterParams: () => {
    const { filters } = get()
    const params: Record<string, string> = {}
    if (filters.status !== 'ALL') params.status = filters.status
    if (filters.urgency !== 'ALL') params.urgency = filters.urgency
    if (filters.complexity !== 'ALL') params.complexity = filters.complexity
    if (filters.pic !== 'ALL') params.pic = filters.pic
    if (filters.legalType !== 'ALL') params.legal_type = filters.legalType
    if (filters.search) params.search = filters.search
    return params
  },
}))
