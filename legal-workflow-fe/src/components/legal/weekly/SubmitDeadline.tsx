import { useState } from 'react'
import { submitWeeklyReport } from '../../../api/legalApi'

interface SubmitDeadlineProps {
  wrpId: string
  sectionEText: string
  onSubmitted: () => void
}

/**
 * Get the next Tuesday 17:00 Asia/Ho_Chi_Minh (UTC+7) = Tuesday 10:00 UTC
 * relative to the current time.
 * If current time is past this week's Tuesday 17:00 VN, deadline has passed for this week.
 */
function getDeadlineUTC(): Date {
  const now = new Date()
  // Find the most recent Monday (start of ISO week)
  const day = now.getUTCDay() // 0=Sun, 1=Mon, ..., 6=Sat
  const diffToMonday = day === 0 ? -6 : 1 - day
  const monday = new Date(now)
  monday.setUTCDate(monday.getUTCDate() + diffToMonday)
  monday.setUTCHours(0, 0, 0, 0)

  // Deadline = Tuesday 10:00 UTC (= 17:00 UTC+7)
  const deadline = new Date(monday)
  deadline.setUTCDate(deadline.getUTCDate() + 1) // Tuesday
  deadline.setUTCHours(10, 0, 0, 0)

  return deadline
}

function formatCountdown(msRemaining: number): string {
  const hours = Math.floor(msRemaining / (1000 * 60 * 60))
  const minutes = Math.floor((msRemaining % (1000 * 60 * 60)) / (1000 * 60))
  return `Còn ${hours} giờ ${minutes} phút`
}

export function SubmitDeadline({ wrpId, sectionEText, onSubmitted }: SubmitDeadlineProps) {
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const now = new Date()
  const deadline = getDeadlineUTC()
  const msRemaining = deadline.getTime() - now.getTime()
  const isPastDeadline = msRemaining <= 0
  const isUrgent = !isPastDeadline && msRemaining <= 2 * 60 * 60 * 1000 // ≤ 2h

  const handleSubmit = async () => {
    setSubmitting(true)
    try {
      await submitWeeklyReport(wrpId, sectionEText)
      setSubmitted(true)
      onSubmitted()
    } catch {
      // handle error silently
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex items-center gap-4 mt-4">
      {isPastDeadline ? (
        <span data-testid="submit-countdown" className="text-sm text-red-600 font-bold">
          Đã quá hạn
        </span>
      ) : (
        <span
          data-testid="submit-countdown"
          className={`text-sm ${isUrgent ? 'text-red-600 font-bold' : 'text-green-600'}`}
        >
          {formatCountdown(msRemaining)}
        </span>
      )}

      <button
        data-testid="btn-submit-weekly"
        onClick={handleSubmit}
        disabled={isPastDeadline || submitting || submitted}
        className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {submitted ? 'Đã nộp' : submitting ? 'Đang nộp...' : 'Nộp báo cáo'}
      </button>

      {submitted && (
        <span className="text-green-600 text-sm">Đã nộp báo cáo thành công</span>
      )}
    </div>
  )
}
