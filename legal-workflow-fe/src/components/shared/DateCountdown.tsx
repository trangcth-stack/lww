function getDaysRemaining(dueDate: string): number {
  const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }))
  const due = new Date(dueDate + 'T23:59:59+07:00')
  const diff = due.getTime() - now.getTime()
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

export function DateCountdown({ dueDate, compact: _compact, hideOverdue }: { dueDate: string; compact?: boolean; hideOverdue?: boolean }) {
  const days = getDaysRemaining(dueDate)

  let color = 'var(--text-2)'
  let fontWeight: number | string = 400
  let text = `${days}d`

  if (days <= 0) {
    if (hideOverdue) {
      color = 'var(--text-3)'
      fontWeight = 400
      text = `${Math.abs(days)}d ago`
    } else {
      color = 'var(--ut1-text)'
      fontWeight = 700
      text = 'OVERDUE'
    }
  } else if (days <= 2) {
    color = 'var(--ut1-text)'
    fontWeight = 600
    text = `${days}d`
  } else if (days <= 7) {
    color = 'var(--ut2-text)'
    fontWeight = 500
    text = `${days}d`
  }

  return (
    <span
      data-testid="date-countdown"
      role="timer"
      aria-label={days <= 0 ? 'Quá hạn' : `Còn ${days} ngày`}
      style={{
        fontSize: 12,
        fontFamily: 'var(--font-mono)',
        fontWeight,
        color,
        letterSpacing: '0.01em',
      }}
    >
      {text}
    </span>
  )
}
