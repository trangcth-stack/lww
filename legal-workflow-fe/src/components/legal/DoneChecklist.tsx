import { useState } from 'react'
import { markDone } from '../../api/legalApi'
import { TaskStatus } from '../../types/lf410'

interface DoneChecklistProps {
  tsiId: string
  status: TaskStatus
  onDone: () => void
}

export function DoneChecklist({ tsiId, status, onDone }: DoneChecklistProps) {
  const [outputOk, setOutputOk] = useState(false)
  const [requesterOk, setRequesterOk] = useState(false)
  const [filesOk, setFilesOk] = useState(false)
  const [driveOk, setDriveOk] = useState(false)
  const [followupOk, setFollowupOk] = useState(false)
  const [driveLink, setDriveLink] = useState('')
  const [followups, setFollowups] = useState<Array<{ title: string }>>([])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (status !== TaskStatus.IN_PROGRESS) return null

  const canSubmit = outputOk && requesterOk && filesOk && driveOk

  const handleSubmit = async () => {
    if (!canSubmit || submitting) return
    setSubmitting(true)
    setError('')
    try {
      await markDone(tsiId, {
        output_meets_goal: outputOk,
        requester_confirmed: requesterOk,
        files_saved_drive: filesOk,
        drive_link_filled: driveOk,
        drive_link: driveLink || undefined,
        follow_up_tasks_identified: followupOk,
        follow_up_tasks: followups,
      })
      onDone()
    } catch (e) {
      setError('Lỗi khi hoàn thành task')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div data-testid="done-checklist" className="space-y-3">
      <h3 className="font-medium text-sm">Done Checklist</h3>

      <label className="flex items-center gap-2 text-sm">
        <input data-testid="check-output" type="checkbox" checked={outputOk} onChange={() => setOutputOk(!outputOk)} />
        Output đạt Goal?
      </label>

      <label className="flex items-center gap-2 text-sm">
        <input data-testid="check-requester" type="checkbox" checked={requesterOk} onChange={() => setRequesterOk(!requesterOk)} />
        Requester đã confirm?
      </label>

      <label className="flex items-center gap-2 text-sm">
        <input data-testid="check-files" type="checkbox" checked={filesOk} onChange={() => setFilesOk(!filesOk)} />
        Files đã lưu Drive?
      </label>

      <label className="flex items-center gap-2 text-sm">
        <input data-testid="check-drive" type="checkbox" checked={driveOk} onChange={() => setDriveOk(!driveOk)} />
        Drive link đã điền NOWA200?
      </label>
      {driveOk && (
        <input
          data-testid="field-drive-link"
          value={driveLink}
          onChange={(e) => setDriveLink(e.target.value)}
          placeholder="https://drive.google.com/..."
          className="w-full border rounded px-2 py-1 text-sm"
        />
      )}

      <label className="flex items-center gap-2 text-sm">
        <input data-testid="check-followup" type="checkbox" checked={followupOk} onChange={() => setFollowupOk(!followupOk)} />
        Follow-up tasks?
      </label>
      {followupOk && (
        <div className="ml-6 space-y-1">
          {followups.map((f, i) => (
            <input
              key={i}
              data-testid={`followup-${i}`}
              value={f.title}
              onChange={(e) => {
                const next = [...followups]
                next[i] = { title: e.target.value }
                setFollowups(next)
              }}
              placeholder="Tiêu đề follow-up"
              className="w-full border rounded px-2 py-1 text-sm"
            />
          ))}
          <button
            data-testid="btn-add-followup"
            onClick={() => setFollowups([...followups, { title: '' }])}
            className="text-blue-600 text-xs hover:underline"
          >
            + Thêm task
          </button>
        </div>
      )}

      {error && <p className="text-red-500 text-sm">{error}</p>}

      <button
        data-testid="btn-submit-done"
        onClick={handleSubmit}
        disabled={!canSubmit || submitting}
        className="w-full bg-green-600 text-white py-2 rounded-lg text-sm font-medium disabled:opacity-50"
      >
        {submitting ? 'Đang xử lý...' : 'Hoàn thành task'}
      </button>
    </div>
  )
}
