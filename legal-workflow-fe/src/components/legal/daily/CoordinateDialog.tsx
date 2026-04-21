import { useEffect, useState } from 'react'
import { coordinateAction, fetchEmployees } from '../../../api/legalApi'
import type { CoordinateActionType, CoordinateResponse, EMP } from '../../../types/lf410'

interface CoordinateDialogProps {
  actionType: CoordinateActionType
  selectedIds: string[]
  onClose: () => void
  onSuccess: () => void
}

export function CoordinateDialog({ actionType, selectedIds, onClose, onSuccess }: CoordinateDialogProps) {
  const [employees, setEmployees] = useState<EMP[]>([])
  const [picId, setPicId] = useState('')
  const [supporterId, setSupporterId] = useState('')
  const [newDeadline, setNewDeadline] = useState('')
  const [extendReason, setExtendReason] = useState('')
  const [escalationReason, setEscalationReason] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<CoordinateResponse | null>(null)

  useEffect(() => {
    if (actionType === 'CHANGE_PIC' || actionType === 'ADD_SUPPORTER') {
      fetchEmployees().then(setEmployees).catch(() => {})
    }
  }, [actionType])

  const isValid = (): boolean => {
    switch (actionType) {
      case 'CHANGE_PIC':
        return picId !== ''
      case 'ADD_SUPPORTER':
        return supporterId !== ''
      case 'EXTEND_DEADLINE':
        return newDeadline !== '' && extendReason.length >= 1
      case 'ESCALATE_BOD':
        return escalationReason.length >= 10
      default:
        return false
    }
  }

  const handleSubmit = async () => {
    setSubmitting(true)
    try {
      const res = await coordinateAction({
        tsi_ids: selectedIds,
        action_type: actionType,
        ...(actionType === 'CHANGE_PIC' && { new_pic_id: picId }),
        ...(actionType === 'ADD_SUPPORTER' && { new_supporter_id: supporterId }),
        ...(actionType === 'EXTEND_DEADLINE' && { new_deadline: newDeadline, extend_reason: extendReason }),
        ...(actionType === 'ESCALATE_BOD' && { escalation_reason: escalationReason }),
      })
      setResult(res)
      if (res.failure_count === 0) {
        onSuccess()
      }
    } catch {
      // handle error
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
      <div data-testid="coordinate-dialog" className="bg-white rounded-lg shadow-xl p-6 w-96">
        <h3 className="font-bold text-lg mb-4">
          {actionType === 'CHANGE_PIC' && 'Đổi PIC'}
          {actionType === 'ADD_SUPPORTER' && 'Thêm Supporter'}
          {actionType === 'EXTEND_DEADLINE' && 'Gia hạn Deadline'}
          {actionType === 'ESCALATE_BOD' && 'Escalate lên BOD'}
        </h3>
        <p className="text-sm text-gray-500 mb-4">{selectedIds.length} task được chọn</p>

        {actionType === 'CHANGE_PIC' && (
          <select
            data-testid="pic-dropdown"
            value={picId}
            onChange={(e) => setPicId(e.target.value)}
            className="w-full border rounded px-3 py-2 text-sm mb-3"
          >
            <option value="">Chọn PIC</option>
            {employees.map((emp) => (
              <option key={emp.emp_id} value={emp.emp_id}>{emp.emp_name}</option>
            ))}
          </select>
        )}

        {actionType === 'ADD_SUPPORTER' && (
          <select
            data-testid="supporter-dropdown"
            value={supporterId}
            onChange={(e) => setSupporterId(e.target.value)}
            className="w-full border rounded px-3 py-2 text-sm mb-3"
          >
            <option value="">Chọn Supporter</option>
            {employees.map((emp) => (
              <option key={emp.emp_id} value={emp.emp_id}>{emp.emp_name}</option>
            ))}
          </select>
        )}

        {actionType === 'EXTEND_DEADLINE' && (
          <>
            <input
              data-testid="new-deadline"
              type="date"
              value={newDeadline}
              onChange={(e) => setNewDeadline(e.target.value)}
              className="w-full border rounded px-3 py-2 text-sm mb-3"
            />
            <textarea
              data-testid="extend-reason"
              placeholder="Lý do gia hạn..."
              value={extendReason}
              onChange={(e) => setExtendReason(e.target.value)}
              className="w-full border rounded px-3 py-2 text-sm mb-3 min-h-[60px]"
            />
          </>
        )}

        {actionType === 'ESCALATE_BOD' && (
          <textarea
            data-testid="escalation-reason"
            placeholder="Lý do escalate (tối thiểu 10 ký tự)..."
            value={escalationReason}
            onChange={(e) => setEscalationReason(e.target.value)}
            className="w-full border rounded px-3 py-2 text-sm mb-3 min-h-[80px]"
          />
        )}

        {result && result.failure_count > 0 && (
          <div className="text-red-600 text-sm mb-3">
            {result.success_count} thành công, {result.failure_count} thất bại
          </div>
        )}

        {result && result.failure_count === 0 && (
          <div className="text-green-600 text-sm mb-3">
            Thao tác thành công ({result.success_count} tasks)
          </div>
        )}

        <div className="flex gap-2 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm border rounded hover:bg-gray-50"
          >
            Đóng
          </button>
          <button
            data-testid="btn-confirm-action"
            onClick={handleSubmit}
            disabled={!isValid() || submitting}
            className="px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? 'Đang xử lý...' : 'Xác nhận'}
          </button>
        </div>
      </div>
    </div>
  )
}
