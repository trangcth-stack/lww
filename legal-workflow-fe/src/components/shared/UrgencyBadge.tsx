import { UrgencyLevel } from '../../types/lf410'

const CONFIG: Record<UrgencyLevel, { label: string; className: string }> = {
  [UrgencyLevel.UT1]: { label: 'Khẩn', className: 'bg-red-100 text-red-800 border-red-300' },
  [UrgencyLevel.UT2]: { label: 'Quan trọng', className: 'bg-yellow-100 text-yellow-800 border-yellow-300' },
  [UrgencyLevel.UT3]: { label: 'Vận hành', className: 'bg-green-100 text-green-800 border-green-300' },
}

export function UrgencyBadge({ level }: { level: UrgencyLevel }) {
  const { label, className } = CONFIG[level] || { label: level, className: 'bg-gray-100 text-gray-600' }
  return (
    <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium border ${className}`} role="status" aria-label={`Mức độ ưu tiên: ${label}`}>
      {label}
    </span>
  )
}
