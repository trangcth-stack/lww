import React, { useEffect, useState } from 'react'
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

const sectionHeadingStyle: React.CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontSize: 15,
  fontWeight: 600,
  color: 'var(--text-0)',
  margin: 0,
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

  return (
    <div data-testid="voitong-page" style={{ padding: '28px 32px', minHeight: '100vh' }}>
      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <h1 style={{
          fontFamily: 'var(--font-display)',
          fontSize: 22,
          fontWeight: 700,
          color: 'var(--text-0)',
          letterSpacing: '-0.02em',
          margin: 0,
        }}>
          Voi Tổng
        </h1>
        <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--text-3)', fontFamily: 'var(--font-body)' }}>
          Strategic review — KPI tháng &amp; Quarterly alignment
        </p>
      </div>

      {/* Monthly KPI */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
          <h2 style={sectionHeadingStyle}>Monthly KPI</h2>
          <input
            data-testid="month-selector"
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            style={inputStyle}
          />
        </div>
        {loading && (
          <div data-testid="voitong-loading" style={{
            height: 120,
            background: 'var(--s2)',
            borderRadius: 8,
            animation: 'pulse 1.4s ease-in-out infinite',
          }} />
        )}
        {!loading && <MonthlyKPIPanel data={monthly} />}
        <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }`}</style>
      </div>

      {/* Quarterly */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
          <h2 style={sectionHeadingStyle}>Quarterly Alignment</h2>
          <input
            data-testid="quarter-selector"
            type="text"
            value={selectedQuarter}
            onChange={(e) => setSelectedQuarter(e.target.value)}
            placeholder="2026-Q2"
            style={{ ...inputStyle, width: 100 }}
          />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <QuarterlyAlignmentPanel alignment={quarterly?.alignment ?? []} />
          <BlockerPatternsPanel patterns={quarterly?.blocker_patterns ?? []} />
        </div>
      </div>
    </div>
  )
}
