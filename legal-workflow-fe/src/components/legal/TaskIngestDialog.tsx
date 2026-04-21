import { useState, useEffect } from 'react'
import { ingestTask, fetchTST } from '../../api/legalApi'
import { LegalType, RequestChannel } from '../../types/lf410'
import type { IngestTaskPayload, IngestTaskResponse } from '../../types/lf410'

interface TaskIngestDialogProps {
  open: boolean
  onClose: () => void
  onSuccess: (result: IngestTaskResponse) => void
}

const CHANNELS = [
  { value: 'DISCORD', label: 'DISCORD' },
  { value: 'ZALO', label: 'ZALO' },
  { value: 'EMAIL', label: 'EMAIL' },
  { value: 'MEETING', label: 'MEETING' },
  { value: 'IN_PERSON', label: 'IN_PERSON' },
  { value: 'AUTO', label: 'AUTO' },
]

export function TaskIngestDialog({ open, onClose, onSuccess }: TaskIngestDialogProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [goal, setGoal] = useState('')
  const [tstId, setTstId] = useState('')
  const [legalType, setLegalType] = useState('')
  const [requestChannel, setRequestChannel] = useState('')
  const [requestedBy, setRequestedBy] = useState('')
  const [source, setSource] = useState('HUMAN')
  const [titleError, setTitleError] = useState('')
  const [tstOptions, setTstOptions] = useState<Array<{ tst_id: string; name: string }>>([])
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<IngestTaskResponse | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      fetchTST(2).then(setTstOptions).catch(() => {})
    }
  }, [open])

  if (!open) return null

  const isValid = title.length >= 5 && tstId && legalType && requestChannel && source
  const showTitleError = titleError && title.length > 0 && title.length < 5

  const handleTitleBlur = () => {
    if (title.length > 0 && title.length < 5) {
      setTitleError('Tiêu đề cần ít nhất 5 ký tự')
    } else {
      setTitleError('')
    }
  }

  const handleSubmit = async () => {
    if (!isValid || submitting) return
    setSubmitting(true)
    setError('')
    try {
      const payload: IngestTaskPayload = {
        title,
        description: description || undefined,
        goal: goal || undefined,
        tst_id: tstId,
        legal_type: legalType as LegalType,
        request_channel: requestChannel as RequestChannel,
        requested_by_external: requestedBy || undefined,
        source: source as 'HUMAN' | 'BOT_DISCORD',
      }
      const res = await ingestTask(payload)
      setResult(res)
      onSuccess(res)
    } catch (e: any) {
      setError(e?.response?.data?.detail || 'Lỗi khi tạo task')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div
        data-testid="ingest-dialog"
        className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md"
      >
        <h2 className="text-lg font-bold mb-4">Nhập task mới</h2>

        {result ? (
          <div className="text-center py-4">
            <div className="text-green-600 font-medium mb-2">
              Task {result.task_code_display} đã tạo thành công
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium">Title *</label>
              <input
                data-testid="field-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onBlur={handleTitleBlur}
                className="w-full border rounded px-2 py-1 text-sm mt-1"
                placeholder="Tiêu đề task"
              />
              {showTitleError && <p className="text-red-500 text-xs mt-1">{titleError}</p>}
            </div>

            <div>
              <label className="text-sm font-medium">Mô tả</label>
              <textarea
                data-testid="field-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                className="w-full border rounded px-2 py-1 text-sm mt-1"
              />
            </div>

            <div>
              <label className="text-sm font-medium">Mục tiêu</label>
              <textarea
                data-testid="field-goal"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                rows={2}
                className="w-full border rounded px-2 py-1 text-sm mt-1"
              />
            </div>

            <div>
              <label className="text-sm font-medium">Task Type *</label>
              <select
                data-testid="field-tst"
                value={tstId}
                onChange={(e) => setTstId(e.target.value)}
                className="w-full border rounded px-2 py-1 text-sm mt-1"
              >
                <option value="">-- Chọn --</option>
                {tstOptions.map((t) => (
                  <option key={t.tst_id} value={t.tst_id}>{t.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm font-medium">Legal Type *</label>
              <select
                data-testid="field-legal-type"
                value={legalType}
                onChange={(e) => setLegalType(e.target.value)}
                className="w-full border rounded px-2 py-1 text-sm mt-1"
              >
                <option value="">-- Chọn --</option>
                <option value="A_ASSET">A_ASSET</option>
                <option value="E_ENTITY">E_ENTITY</option>
                <option value="L_LABOR">L_LABOR</option>
              </select>
            </div>

            <div>
              <label className="text-sm font-medium">Kênh nhận *</label>
              <select
                data-testid="field-request-channel"
                value={requestChannel}
                onChange={(e) => setRequestChannel(e.target.value)}
                className="w-full border rounded px-2 py-1 text-sm mt-1"
              >
                <option value="">-- Chọn --</option>
                {CHANNELS.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm font-medium">Người yêu cầu (bên ngoài)</label>
              <input
                data-testid="field-requested-by"
                value={requestedBy}
                onChange={(e) => setRequestedBy(e.target.value)}
                className="w-full border rounded px-2 py-1 text-sm mt-1"
              />
            </div>

            <div>
              <label className="text-sm font-medium">Nguồn *</label>
              <select
                data-testid="field-source"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                className="w-full border rounded px-2 py-1 text-sm mt-1"
              >
                <option value="HUMAN">HUMAN</option>
                <option value="BOT_DISCORD">BOT_DISCORD</option>
              </select>
            </div>

            {error && <p className="text-red-500 text-sm">{error}</p>}

            <div className="flex justify-end gap-2 mt-4">
              <button
                data-testid="btn-cancel-ingest"
                onClick={onClose}
                className="px-4 py-2 border rounded-lg text-sm"
              >
                Cancel
              </button>
              <button
                data-testid="btn-submit-ingest"
                onClick={handleSubmit}
                disabled={!isValid || submitting}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm disabled:opacity-50"
              >
                {submitting ? 'Đang tạo...' : 'Nhập task'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
