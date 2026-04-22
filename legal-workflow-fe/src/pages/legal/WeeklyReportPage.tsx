import React, { useEffect, useState } from 'react'
import { fetchWeeklyDraft } from '../../api/legalApi'
import { useWeeklyStore } from '../../stores/weeklyStore'
import { SectionA } from '../../components/legal/weekly/SectionA'
import { SectionTaskTable } from '../../components/legal/weekly/SectionTaskTable'
import { SectionE } from '../../components/legal/weekly/SectionE'
import { SubmitDeadline } from '../../components/legal/weekly/SubmitDeadline'
import type { WeeklyDraftResponse } from '../../types/lf410'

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

export function WeeklyReportPage() {
  const { selectedWeek, setSelectedWeek, sectionEText, setSectionEText } = useWeeklyStore()
  const [draft, setDraft] = useState<WeeklyDraftResponse | null>(null)
  const [loading, setLoading] = useState(true)

  const loadDraft = async (week: string) => {
    setLoading(true)
    try {
      const data = await fetchWeeklyDraft(week)
      setDraft(data)
    } catch {
      setDraft(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDraft(selectedWeek)
  }, [selectedWeek])

  const handleWeekChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedWeek(e.target.value)
  }

  return (
    <div style={{ padding: '28px 32px', minHeight: '100vh' }}>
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
            Báo cáo tuần
          </h1>
          <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--text-3)', fontFamily: 'var(--font-body)' }}>
            Weekly Report — submit trước 17h Thứ 3
          </p>
        </div>
        <input
          data-testid="week-selector"
          type="week"
          value={selectedWeek}
          onChange={handleWeekChange}
          style={inputStyle}
        />
      </div>

      {loading && (
        <div data-testid="weekly-loading" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} style={{
              height: 88,
              background: 'var(--s2)',
              borderRadius: 8,
              animation: 'pulse 1.4s ease-in-out infinite',
            }} />
          ))}
          <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }`}</style>
        </div>
      )}

      {!loading && draft && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 900 }}>
          <SectionA data={draft.section_a} />

          <SectionTaskTable
            testId="section-b"
            title="B. Task ưu tiên (UT1 hoặc L1/L2)"
            tasks={draft.section_b}
            emptyMessage="Không có task ưu tiên"
          />

          <SectionTaskTable
            testId="section-c"
            title="C. Deadline ≤ 7 ngày"
            tasks={draft.section_c}
            emptyMessage="Không có task sắp đến hạn"
          />

          <SectionTaskTable
            testId="section-d"
            title="D. Hoàn thành trong tuần"
            tasks={draft.section_d}
            emptyMessage="Chưa có task hoàn thành"
          />

          <SectionE value={sectionEText} onChange={setSectionEText} />

          <SubmitDeadline
            wrpId={draft.wrp_id}
            sectionEText={sectionEText}
            onSubmitted={() => loadDraft(selectedWeek)}
          />
        </div>
      )}
    </div>
  )
}
