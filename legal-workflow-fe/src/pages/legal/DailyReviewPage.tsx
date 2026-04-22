import React, { useEffect, useState } from 'react'
import { useAuthStore } from '../../stores/auth.store'
import { useDailyReviewStore } from '../../stores/dailyReviewStore'
import { fetchDailyReview } from '../../api/legalApi'
import { ReviewTaskPanel } from '../../components/legal/daily/ReviewTaskPanel'
import { BlockerPanel } from '../../components/legal/daily/BlockerPanel'
import { WorkloadChart } from '../../components/legal/daily/WorkloadChart'
import type { DailyReviewResponse } from '../../types/lf410'

const inputStyle: React.CSSProperties = {
  padding: '6px 10px',
  borderRadius: 6,
  border: '1px solid var(--border)',
  background: 'var(--s0)',
  color: 'var(--text-1)',
  fontSize: 13,
  fontFamily: 'var(--font-body)',
  outline: 'none',
}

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
    } catch {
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
      <div style={{
        padding: '64px 32px',
        textAlign: 'center',
        color: 'var(--text-3)',
        fontFamily: 'var(--font-body)',
        fontSize: 14,
      }}>
        Chỉ dành cho Manager
      </div>
    )
  }

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedDate(e.target.value)
  }

  return (
    <div data-testid="daily-review-page" style={{ padding: '28px 32px', minHeight: '100vh' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
        <div>
          <h1 style={{
            fontFamily: 'var(--font-display)',
            fontSize: 22,
            fontWeight: 700,
            color: 'var(--text-0)',
            letterSpacing: '-0.02em',
            margin: 0,
          }}>
            Daily Review
          </h1>
          <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--text-3)', fontFamily: 'var(--font-body)' }}>
            Manager overview — UT1, deadline, blocker, workload
          </p>
        </div>
        <input
          data-testid="date-picker"
          type="date"
          value={selectedDate}
          onChange={handleDateChange}
          style={inputStyle}
          aria-label="Chọn ngày review"
        />
      </div>

      {loading && (
        <div data-testid="daily-loading" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} style={{
              height: 120,
              background: 'var(--s2)',
              borderRadius: 8,
              animation: 'pulse 1.4s ease-in-out infinite',
            }} />
          ))}
          <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }`}</style>
        </div>
      )}

      {!loading && error && (
        <div style={{
          padding: '12px 16px',
          borderRadius: 8,
          background: 'var(--ut1-bg)',
          color: 'var(--ut1-text)',
          fontSize: 13,
        }}>
          {error}
        </div>
      )}

      {!loading && !error && data && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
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
        <div style={{
          textAlign: 'center',
          color: 'var(--text-3)',
          fontSize: 14,
          padding: '48px 0',
          fontFamily: 'var(--font-body)',
        }}>
          Không có dữ liệu cho ngày này
        </div>
      )}
    </div>
  )
}
