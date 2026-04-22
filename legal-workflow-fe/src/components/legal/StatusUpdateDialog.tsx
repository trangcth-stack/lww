import { useState } from 'react'
import { submitStatusUpdate } from '../../api/legalApi'
import { TaskStatus } from '../../types/lf410'

// Merged FORBIDDEN list — AP §5.2 + implementation (synced with BE)
const FORBIDDEN = [
  'dang lam', 'doi ket qua', 'in progress', 'tbd', 'todo',
  'đang xử lý', 'đang làm', 'ok', 'done', 'xong',
  'no update', 'không có gì', 'bình thường', 'vẫn vậy', 'chưa có gì mới',
]

interface StatusUpdateDialogProps {
  tsiId: string
  status: string
  onUpdated: () => void
}

function hasForbidden(text: string): boolean {
  const lower = text.toLowerCase()
  return FORBIDDEN.some((f) => lower.includes(f))
}

export function StatusUpdateDialog({ tsiId, status, onUpdated }: StatusUpdateDialogProps) {
  const [open, setOpen] = useState(false)
  const [doneDesc, setDoneDesc] = useState('')
  const [nextStep, setNextStep] = useState('')
  const [blocker, setBlocker] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (status !== TaskStatus.IN_PROGRESS) return null

  const doneError = hasForbidden(doneDesc)
  const nextError = hasForbidden(nextStep)
  const blockerError = hasForbidden(blocker)
  const anyForbidden = doneError || nextError || blockerError

  const isValid =
    doneDesc.length >= 10 &&
    nextStep.length >= 10 &&
    !anyForbidden

  const handleSubmit = async () => {
    setSubmitting(true)
    try {
      await submitStatusUpdate(tsiId, {
        done_description: doneDesc,
        next_step: nextStep,
        blocker: blocker.length > 0 ? blocker : null,
      })
      setOpen(false)
      setDoneDesc('')
      setNextStep('')
      setBlocker('')
      onUpdated()
    } catch {
      // error handling
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <button
        data-testid="btn-status-update"
        onClick={() => setOpen(true)}
        className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
      >
        Cập nhật hiện trạng
      </button>

      {open && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
          <div data-testid="status-update-dialog" className="bg-white rounded-lg shadow-xl p-6 w-[440px]">
            <h3 className="font-bold text-lg mb-4">Cập nhật hiện trạng</h3>

            <div className="space-y-3">
              <div>
                <label className="text-sm text-gray-600">Đã làm (tối thiểu 10 ký tự)</label>
                <textarea
                  data-testid="field-done_description"
                  value={doneDesc}
                  onChange={(e) => setDoneDesc(e.target.value)}
                  className="w-full border rounded px-3 py-2 text-sm min-h-[60px]"
                  placeholder="Mô tả công việc đã hoàn thành..."
                />
                {doneError && <p className="text-red-600 text-xs mt-1">Không được dùng từ lười</p>}
              </div>

              <div>
                <label className="text-sm text-gray-600">Bước tiếp theo (tối thiểu 10 ký tự)</label>
                <textarea
                  data-testid="field-next_step"
                  value={nextStep}
                  onChange={(e) => setNextStep(e.target.value)}
                  className="w-full border rounded px-3 py-2 text-sm min-h-[60px]"
                  placeholder="Mô tả bước tiếp theo..."
                />
                {nextError && <p className="text-red-600 text-xs mt-1">Không được dùng từ lười</p>}
              </div>

              <div>
                <label className="text-sm text-gray-600">Blocker (không bắt buộc)</label>
                <textarea
                  data-testid="field-blocker"
                  value={blocker}
                  onChange={(e) => setBlocker(e.target.value)}
                  className="w-full border rounded px-3 py-2 text-sm min-h-[40px]"
                  placeholder="Mô tả vấn đề đang bị block..."
                />
                {blockerError && <p className="text-red-600 text-xs mt-1">Không được dùng từ lười</p>}
                {blocker.length > 0 && !blockerError && (
                  <p className="text-yellow-600 text-xs mt-1">Blocker sẽ được báo cáo cho Manager</p>
                )}
              </div>
            </div>

            <div className="flex gap-2 justify-end mt-4">
              <button onClick={() => setOpen(false)} className="px-4 py-2 text-sm border rounded hover:bg-gray-50">Hủy</button>
              <button
                data-testid="btn-submit-status"
                onClick={handleSubmit}
                disabled={!isValid || submitting}
                className="px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? 'Đang gửi...' : 'Gửi cập nhật'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
