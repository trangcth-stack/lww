import type { CoordinateActionType } from '../../../types/lf410'

interface BulkActionsBarProps {
  selectedIds: string[]
  onAction: (actionType: CoordinateActionType) => void
}

const ACTIONS: { type: CoordinateActionType; label: string }[] = [
  { type: 'CHANGE_PIC', label: 'Đổi PIC' },
  { type: 'ADD_SUPPORTER', label: 'Thêm Supporter' },
  { type: 'EXTEND_DEADLINE', label: 'Gia hạn DDL' },
  { type: 'ESCALATE_BOD', label: 'Escalate BOD' },
]

export function BulkActionsBar({ selectedIds, onAction }: BulkActionsBarProps) {
  if (selectedIds.length === 0) return null

  return (
    <div
      data-testid="bulk-actions-bar"
      className="fixed bottom-0 left-0 right-0 bg-white border-t shadow-lg px-6 py-3 flex items-center gap-3 z-30"
    >
      <span className="text-sm text-gray-600 mr-2">
        {selectedIds.length} task đã chọn
      </span>
      {ACTIONS.map((a) => (
        <button
          key={a.type}
          data-testid={`action-${a.type}`}
          onClick={() => onAction(a.type)}
          className="px-3 py-1.5 text-sm border rounded hover:bg-gray-50"
        >
          {a.label}
        </button>
      ))}
    </div>
  )
}
