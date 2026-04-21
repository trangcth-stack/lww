import { TaskStatus } from '../../types/lf410'

const CONFIG: Record<string, { label: string; className: string }> = {
  [TaskStatus.NOT_START]: { label: 'Chưa bắt đầu', className: 'bg-gray-100 text-gray-700' },
  [TaskStatus.IN_PROGRESS]: { label: 'Đang xử lý', className: 'bg-blue-100 text-blue-700' },
  [TaskStatus.COMPLETED]: { label: 'Hoàn thành', className: 'bg-green-100 text-green-700' },
  [TaskStatus.CANCELLED]: { label: 'Đã hủy', className: 'bg-red-100 text-red-700' },
}

export function StatusBadge({ status }: { status: string }) {
  const { label, className } = CONFIG[status] || { label: status, className: 'bg-gray-100 text-gray-600' }
  return (
    <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${className}`} role="status" aria-label={`Trạng thái: ${label}`}>
      {label}
    </span>
  )
}
