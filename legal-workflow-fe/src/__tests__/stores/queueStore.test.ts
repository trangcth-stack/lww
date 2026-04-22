import { describe, it, expect, beforeEach } from 'vitest'
import { useQueueStore } from '../../stores/queueStore'
import { useWeeklyStore } from '../../stores/weeklyStore'
import { useDailyReviewStore } from '../../stores/dailyReviewStore'

describe('Zustand Stores', () => {
  beforeEach(() => {
    useQueueStore.setState(useQueueStore.getInitialState())
    useWeeklyStore.setState(useWeeklyStore.getInitialState())
    useDailyReviewStore.setState(useDailyReviewStore.getInitialState())
  })

  it('TC-4.1: useQueueStore initializes with all filters as ALL', () => {
    const state = useQueueStore.getState()
    expect(state.filters.status).toBe('ALL')
    expect(state.filters.urgency).toBe('ALL')
    expect(state.filters.complexity).toBe('ALL')
    expect(state.filters.pic).toBe('ALL')
    expect(state.filters.legalType).toBe('ALL')
    expect(state.filters.search).toBe('')
  })

  it('TC-4.2: setFilter updates status', () => {
    useQueueStore.getState().setFilter('status', 'IN_PROGRESS')
    expect(useQueueStore.getState().filters.status).toBe('IN_PROGRESS')
  })

  it('TC-4.3: resetFilters resets all to ALL', () => {
    useQueueStore.getState().setFilter('status', 'IN_PROGRESS')
    useQueueStore.getState().setFilter('urgency', 'UT1')
    useQueueStore.getState().resetFilters()
    const state = useQueueStore.getState()
    expect(state.filters.status).toBe('ALL')
    expect(state.filters.urgency).toBe('ALL')
  })

  it('TC-4.4: toggleTaskSelection adds/removes', () => {
    useQueueStore.getState().toggleTaskSelection('TSI001')
    expect(useQueueStore.getState().selectedTaskIds).toContain('TSI001')
    useQueueStore.getState().toggleTaskSelection('TSI001')
    expect(useQueueStore.getState().selectedTaskIds).not.toContain('TSI001')
  })

  it('TC-4.5: selectAllTasks sets all', () => {
    useQueueStore.getState().selectAllTasks(['TSI001', 'TSI002', 'TSI003'])
    expect(useQueueStore.getState().selectedTaskIds).toEqual(['TSI001', 'TSI002', 'TSI003'])
  })

  it('TC-4.6: clearSelection empties', () => {
    useQueueStore.getState().selectAllTasks(['TSI001', 'TSI002'])
    useQueueStore.getState().clearSelection()
    expect(useQueueStore.getState().selectedTaskIds).toEqual([])
  })

  it('TC-4.7: useWeeklyStore initializes with current ISO week', () => {
    const state = useWeeklyStore.getState()
    // Should be a valid ISO week string like "2026-W16"
    expect(state.selectedWeek).toMatch(/^\d{4}-W\d{2}$/)
  })

  it('TC-4.8: useDailyReviewStore initializes with today', () => {
    const state = useDailyReviewStore.getState()
    const today = new Date().toISOString().slice(0, 10)
    expect(state.selectedDate).toBe(today)
  })

  it('TC-4.9: Multiple setFilter calls produce correct combined getFilterParams', () => {
    const store = useQueueStore.getState()
    store.setFilter('status', 'IN_PROGRESS')
    store.setFilter('urgency', 'UT1')
    const params = useQueueStore.getState().getFilterParams()
    expect(params).toEqual({ status: 'IN_PROGRESS', urgency: 'UT1' })
  })

  it('TC-4.10: getFilterParams excludes ALL values', () => {
    useQueueStore.getState().setFilter('status', 'IN_PROGRESS')
    const params = useQueueStore.getState().getFilterParams()
    expect(params.status).toBe('IN_PROGRESS')
    expect(params).not.toHaveProperty('urgency')
    expect(params).not.toHaveProperty('complexity')
  })
})
