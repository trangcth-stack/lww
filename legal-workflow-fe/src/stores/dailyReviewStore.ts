import { create } from 'zustand'

interface DailyReviewState {
  selectedDate: string
  selectedTaskIds: string[]
  setSelectedDate: (date: string) => void
  toggleTaskSelection: (id: string) => void
  selectAllTasks: (ids: string[]) => void
  clearSelection: () => void
}

export const useDailyReviewStore = create<DailyReviewState>()((set) => ({
  selectedDate: new Date().toISOString().slice(0, 10),
  selectedTaskIds: [],
  setSelectedDate: (date) => set({ selectedDate: date }),
  toggleTaskSelection: (id) =>
    set((state) => ({
      selectedTaskIds: state.selectedTaskIds.includes(id)
        ? state.selectedTaskIds.filter((i) => i !== id)
        : [...state.selectedTaskIds, id],
    })),
  selectAllTasks: (ids) => set({ selectedTaskIds: ids }),
  clearSelection: () => set({ selectedTaskIds: [] }),
}))
