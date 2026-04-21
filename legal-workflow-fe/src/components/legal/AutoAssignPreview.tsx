import { useEffect, useState } from 'react'
import { autoAssign } from '../../api/legalApi'
import type { AutoAssignResponse } from '../../types/lf410'

interface AutoAssignPreviewProps {
  tsiId: string
}

export function AutoAssignPreview({ tsiId }: AutoAssignPreviewProps) {
  const [data, setData] = useState<AutoAssignResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    setLoading(true)
    setError(false)
    autoAssign(tsiId)
      .then((res) => {
        setData(res)
        setLoading(false)
      })
      .catch(() => {
        setError(true)
        setLoading(false)
      })
  }, [tsiId])

  if (loading) {
    return (
      <div data-testid="auto-assign-loading" className="bg-gray-50 rounded-lg p-4 mt-3">
        <div className="animate-pulse flex space-x-4">
          <div className="h-4 bg-gray-200 rounded w-3/4" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div data-testid="auto-assign-card" className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-3">
        <p className="text-yellow-700 text-sm">
          Không tìm được rule phù hợp, vui lòng phân công thủ công
        </p>
      </div>
    )
  }

  if (!data) return null

  return (
    <div data-testid="auto-assign-card" className="bg-gray-50 rounded-lg p-4 mt-3 space-y-2">
      <h3 className="font-medium text-sm">Gợi ý phân công tự động</h3>
      <div className="grid grid-cols-2 gap-2 text-sm">
        <div>
          <span className="text-gray-500">PIC:</span>{' '}
          <span className="font-medium">{data.pic_name}</span>
        </div>
        <div data-testid="assign-backup">
          <span className="text-gray-500">Backup:</span>{' '}
          <span>{data.default_backup_name ?? '—'}</span>
        </div>
        <div data-testid="assign-sla">
          <span className="text-gray-500">SLA:</span>{' '}
          <span>{data.sla_display} ({data.sla_hours} giờ)</span>
        </div>
        <div>
          <span className="text-gray-500">Rule:</span>{' '}
          <span>{data.matched_rule}</span>
        </div>
        {data.match_reason && (
          <div className="col-span-2">
            <span className="text-gray-500">Lý do:</span>{' '}
            <span>{data.match_reason}</span>
          </div>
        )}
      </div>
    </div>
  )
}
