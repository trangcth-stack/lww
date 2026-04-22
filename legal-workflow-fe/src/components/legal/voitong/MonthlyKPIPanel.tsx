import type { MonthlyReviewResponse } from '../../../types/lf410'

interface MonthlyKPIPanelProps {
  data?: MonthlyReviewResponse | null
}

function slaColor(v: number): string {
  if (v >= 90) return 'border-green-300 bg-green-50 text-green-800'
  if (v >= 70) return 'border-yellow-300 bg-yellow-50 text-yellow-800'
  return 'border-red-300 bg-red-50 text-red-800'
}

function KPICard({ testId, label, value, className = '' }: { testId: string; label: string; value: React.ReactNode; className?: string }) {
  return (
    <div data-testid={testId} className={`border rounded-lg p-4 ${className}`}>
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <div className="text-lg font-bold">{value}</div>
    </div>
  )
}

export function MonthlyKPIPanel({ data: rawData }: MonthlyKPIPanelProps) {
  if (!rawData) {
    return <p className="text-gray-500 text-sm">Không có dữ liệu KPI</p>
  }
  const data = rawData
  const byLegalType = data.by_legal_type ?? {}
  const byUrgency = data.by_urgency ?? {}
  const blockerCount = data.blocker_count ?? 0
  const slaCompliance = data.sla_compliance ?? 0

  return (
    <div className="space-y-4">
      {/* Row 1: 4 hero cards */}
      <div className="grid grid-cols-4 gap-4">
        <KPICard testId="kpi-total_tasks" label="Tổng task" value={data.total_tasks ?? 0} />
        <KPICard testId="kpi-completion_rate" label="Tỷ lệ hoàn thành" value={`${data.completion_rate ?? 0}%`} />
        <KPICard
          testId="kpi-sla_compliance"
          label="SLA Compliance"
          value={`${slaCompliance}%`}
          className={slaColor(slaCompliance)}
        />
        <KPICard testId="kpi-avg_resolution" label="Thời gian xử lý TB" value={`${data.avg_resolution_days ?? 0} ngày`} />
      </div>
      {/* Row 2: 3 breakdown cards */}
      <div className="grid grid-cols-3 gap-4">
        <KPICard
          testId="kpi-blockers"
          label="Blockers"
          value={blockerCount}
          className={blockerCount > 0 ? 'border-red-300 bg-red-50 text-red-800' : ''}
        />
        <KPICard
          testId="kpi-by_legal_type"
          label="Theo loại"
          value={
            <span className="text-sm">
              A: {byLegalType.A_ASSET ?? 0} | E: {byLegalType.E_ENTITY ?? 0} | L: {byLegalType.L_LABOR ?? 0}
            </span>
          }
        />
        <KPICard
          testId="kpi-by_urgency"
          label="Theo mức độ"
          value={
            <span className="text-sm">
              UT1: {byUrgency.UT1 ?? 0} | UT2: {byUrgency.UT2 ?? 0} | UT3: {byUrgency.UT3 ?? 0}
            </span>
          }
        />
      </div>
    </div>
  )
}
