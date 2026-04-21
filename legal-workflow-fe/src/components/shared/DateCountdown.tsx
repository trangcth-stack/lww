function getDaysRemaining(dueDate: string): number {
  const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }))
  const due = new Date(dueDate + 'T23:59:59+07:00')
  const diff = due.getTime() - now.getTime()
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

export function DateCountdown({ dueDate }: { dueDate: string }) {
  const days = getDaysRemaining(dueDate)

  let className = 'text-gray-600'
  let text = `${days}d`

  if (days <= 0) {
    className = 'text-red-600 font-bold'
    text = 'OVERDUE'
  } else if (days <= 2) {
    className = 'text-red-600 font-medium'
    text = `${days}d`
  } else if (days <= 7) {
    className = 'text-yellow-600 font-medium'
    text = `${days}d`
  }

  return (
    <span data-testid="date-countdown" className={`text-xs ${className}`} role="timer" aria-label={days <= 0 ? 'Quá hạn' : `Còn ${days} ngày`}>
      {text}
    </span>
  )
}
