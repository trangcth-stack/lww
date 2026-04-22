import { useState } from 'react'
import { escalateTask } from '../../api/legalApi'
import { TaskStatus } from '../../types/lf410'

// Merged FORBIDDEN list — AP §5.2 + implementation (synced with BE)
const FORBIDDEN = [
  'dang lam', 'doi ket qua', 'in progress', 'tbd', 'todo',
  'đang xử lý', 'đang làm', 'ok', 'done', 'xong',
  'no update', 'không có gì', 'bình thường', 'vẫn vậy', 'chưa có gì mới',
]

interface EscalationButtonProps {
  tsiId: string
  status: TaskStatus
  onEscalated: () => void
}

export function EscalationButton({ tsiId, status, onEscalated }: EscalationButtonProps) {
  const [open, setOpen] = useState(false)
  const [description, setDescription] = useState('')
  const [target, setTarget] = useState('LEGAL_MANAGER')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (status !== TaskStatus.IN_PROGRESS) return null

  const validate = (text: string): string => {
    if (text.length > 0 && text.length < 10) return 'Cần ít nhất 10 ký tự'
    const lower = text.toLowerCase()
    for (const word of FORBIDDEN) {
      if (lower.includes(word)) return `Không được dùng "${word}"`
    }
    return ''
  }

  const handleBlur = () => {
    setError(validate(description))
  }

  const handleSubmit = async () => {
    const err = validate(description)
    if (err) { setError(err); return }
    setSubmitting(true)
    try {
      await escalateTask(tsiId, { blocker_description: description, escalation_target: target })
      setOpen(false)
      setDescription('')
      onEscalated()
    } catch (e) {
      setError('Lỗi khi gửi escalation')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <button
        data-testid="btn-escalate"
        onClick={() => setOpen(true)}
        className="text-red-600 text-sm font-medium hover:underline"
      >
        Báo blocker
      </button>

      {open && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div data-testid="escalation-dialog" className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md">
            <h3 className="font-bold mb-3">Báo cáo Blocker</h3>
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium">Mô tả blocker *</label>
                <textarea
                  data-testid="field-blocker-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  onBlur={handleBlur}
                  rows={3}
                  className="w-full border rounded px-2 py-1 text-sm mt-1"
                />
                {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
              </div>
              <div>
                <label className="text-sm font-medium">Escalation target</label>
                <select
                  data-testid="field-escalation-target"
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                  className="w-full border rounded px-2 py-1 text-sm mt-1"
                >
                  <option value="LEGAL_MANAGER">LEGAL_MANAGER</option>
                  <option value="BOD">BOD</option>
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  data-testid="btn-cancel-escalation"
                  onClick={() => { setOpen(false); setDescription(''); setError('') }}
                  className="px-4 py-2 border rounded-lg text-sm"
                >
                  Cancel
                </button>
                <button
                  data-testid="btn-submit-escalation"
                  onClick={handleSubmit}
                  disabled={submitting || description.length < 10}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm disabled:opacity-50"
                >
                  Gửi
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
