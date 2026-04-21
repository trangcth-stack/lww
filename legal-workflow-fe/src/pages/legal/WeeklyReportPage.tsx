import { useEffect, useState } from 'react'
import { fetchWeeklyDraft } from '../../api/legalApi'
import { useWeeklyStore } from '../../stores/weeklyStore'
import { SectionA } from '../../components/legal/weekly/SectionA'
import { SectionTaskTable } from '../../components/legal/weekly/SectionTaskTable'
import { SectionE } from '../../components/legal/weekly/SectionE'
import { SubmitDeadline } from '../../components/legal/weekly/SubmitDeadline'
import type { WeeklyDraftResponse } from '../../types/lf410'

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
    const value = e.target.value
    setSelectedWeek(value)
  }

  return (
    <div className="p-6 max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold">Báo cáo tuần</h1>
        <input
          data-testid="week-selector"
          type="week"
          value={selectedWeek}
          onChange={handleWeekChange}
          className="border rounded px-3 py-1.5 text-sm"
        />
      </div>

      {loading && (
        <div data-testid="weekly-loading" className="space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-gray-100 rounded animate-pulse" />
          ))}
        </div>
      )}

      {!loading && draft && (
        <div className="space-y-6">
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
