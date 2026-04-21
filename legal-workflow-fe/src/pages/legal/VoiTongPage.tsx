import { useEffect, useState } from 'react'
import { useAuthStore } from '../../stores/auth.store'
import { fetchMonthlyReview, fetchQuarterlyReview } from '../../api/legalApi'
import { MonthlyKPIPanel } from '../../components/legal/voitong/MonthlyKPIPanel'
import { QuarterlyAlignmentPanel } from '../../components/legal/voitong/QuarterlyAlignmentPanel'
import { BlockerPatternsPanel } from '../../components/legal/voitong/BlockerPatternsPanel'
import type { MonthlyReviewResponse, QuarterlyReviewResponse } from '../../types/lf410'

function getCurrentMonth(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

function getCurrentQuarter(): string {
  const now = new Date()
  const q = Math.ceil((now.getMonth() + 1) / 3)
  return `${now.getFullYear()}-Q${q}`
}

export function VoiTongPage() {
  const { user } = useAuthStore()
  const isManager = user?.role_legal === 'LEGAL_MANAGER' || user?.role_legal === 'Approver'

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth())
  const [selectedQuarter, setSelectedQuarter] = useState(getCurrentQuarter())
  const [monthly, setMonthly] = useState<MonthlyReviewResponse | null>(null)
  const [quarterly, setQuarterly] = useState<QuarterlyReviewResponse | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isManager) return
    setLoading(true)
    fetchMonthlyReview(selectedMonth)
      .then(setMonthly)
      .catch(() => setMonthly(null))
      .finally(() => setLoading(false))
  }, [selectedMonth, isManager])

  useEffect(() => {
    if (!isManager) return
    fetchQuarterlyReview(selectedQuarter)
      .then(setQuarterly)
      .catch(() => setQuarterly(null))
  }, [selectedQuarter, isManager])

  if (!isManager) {
    return <div className="p-6 text-center text-gray-500">Chỉ dành cho Manager</div>
  }

  return (
    <div data-testid="voitong-page" className="p-6">
      <h1 className="text-xl font-bold mb-6">Voi Tổng</h1>

      <div className="mb-6">
        <div className="flex items-center gap-4 mb-4">
          <h2 className="font-semibold">Monthly KPI</h2>
          <input
            data-testid="month-selector"
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="border rounded px-3 py-1.5 text-sm"
          />
        </div>
        {loading && <div data-testid="voitong-loading" className="h-32 bg-gray-100 rounded animate-pulse" />}
        {!loading && <MonthlyKPIPanel data={monthly} />}
      </div>

      <div className="mb-6">
        <div className="flex items-center gap-4 mb-4">
          <h2 className="font-semibold">Quarterly Alignment</h2>
          <input
            data-testid="quarter-selector"
            type="text"
            value={selectedQuarter}
            onChange={(e) => setSelectedQuarter(e.target.value)}
            placeholder="2026-Q2"
            className="border rounded px-3 py-1.5 text-sm w-28"
          />
        </div>
        <QuarterlyAlignmentPanel alignment={quarterly?.alignment ?? []} />
        <BlockerPatternsPanel patterns={quarterly?.blocker_patterns ?? []} />
      </div>
    </div>
  )
}
