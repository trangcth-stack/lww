import { useEffect, useState } from 'react'
import { useAuthStore } from '../../stores/auth.store'
import { useDailyReviewStore } from '../../stores/dailyReviewStore'
import { fetchDailyReview } from '../../api/legalApi'
import { ReviewTaskPanel } from '../../components/legal/daily/ReviewTaskPanel'
import { BlockerPanel } from '../../components/legal/daily/BlockerPanel'
import { WorkloadChart } from '../../components/legal/daily/WorkloadChart'
import type { DailyReviewResponse } from '../../types/lf410'

export function DailyReviewPage() {
  const { user } = useAuthStore()
  const { selectedDate, setSelectedDate } = useDailyReviewStore()
  const [data, setData] = useState<DailyReviewResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const isManager = user?.role_legal === 'LEGAL_MANAGER' || user?.role_legal === 'Approver'

  const loadData = async (date: string) => {
    setLoading(true)
    setError(null)
    try {
      const result = await fetchDailyReview(date)
      setData(result)
    } catch (e) {
      setData(null)
      setError('Không thể tải dữ liệu Daily Review')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isManager) {
      loadData(selectedDate)
    }
  }, [selectedDate, isManager])

  if (!isManager) {
    return (
      <div className="p-6 text-center text-gray-500">
        Chỉ dành cho Manager
      </div>
    )
  }

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedDate(e.target.value)
  }

  return (
    <div data-testid="daily-review-page" className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold">Daily Review</h1>
        <input
          data-testid="date-picker"
          type="date"
          value={selectedDate}
          onChange={handleDateChange}
          className="border rounded px-3 py-1.5 text-sm"
          aria-label="Chọn ngày review"
        />
      </div>

      {loading && (
        <div data-testid="daily-loading" className="space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-gray-100 rounded animate-pulse" />
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="text-center text-red-500 py-8">{error}</div>
      )}

      {!loading && !error && data && (
        <div className="space-y-6">
          <ReviewTaskPanel
            testId="ut1-panel"
            title="UT1 — Khẩn cấp"
            tasks={data.ut1_tasks ?? []}
          />

          <ReviewTaskPanel
            testId="deadline-panel"
            title="Deadline ≤ 7 ngày"
            tasks={data.deadline_tasks ?? []}
          />

          <ReviewTaskPanel
            testId="overdue-panel"
            title="Quá hạn"
            tasks={data.overdue_tasks ?? []}
            showDateCountdown
          />

          <BlockerPanel tasks={data.blocker_tasks ?? []} />

          <WorkloadChart workload={data.workload ?? []} />
        </div>
      )}

      {!loading && !error && !data && (
        <div className="text-center text-gray-500 py-8">Không có dữ liệu cho ngày này</div>
      )}
    </div>
  )
}
