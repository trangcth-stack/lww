import { TaskStatus } from '../../types/lf410'

const CONFIG: Record<string, { label: string; bg: string; text: string }> = {
  [TaskStatus.NOT_START]:        { label: 'Chưa bắt đầu', bg: 'var(--s2)',                            text: 'var(--text-2)' },
  [TaskStatus.IN_PROGRESS]:      { label: 'Đang xử lý',   bg: 'var(--accent-muted)',                  text: 'var(--accent)' },
  [TaskStatus.WAITING_APPROVAL]: { label: 'Chờ duyệt',    bg: 'oklch(0.93 0.05 55)',                  text: 'oklch(0.48 0.15 55)' },
  [TaskStatus.COMPLETED]:        { label: 'Hoàn thành',   bg: 'var(--ut3-bg)',                        text: 'var(--ut3-text)' },
  [TaskStatus.CANCELLED]:        { label: 'Đã hủy',       bg: 'var(--ut1-bg)',                        text: 'var(--ut1-text)' },
}

export function StatusBadge({ status }: { status: string }) {
  const cfg = CONFIG[status] || { label: status, bg: 'var(--s2)', text: 'var(--text-2)' }
  return (
    <span
      role="status"
      aria-label={`Trạng thái: ${cfg.label}`}
      style={{
        display: 'inline-block',
        padding: '2px 8px',
        borderRadius: 4,
        fontSize: 11.5,
        fontWeight: 500,
        fontFamily: 'var(--font-body)',
        background: cfg.bg,
        color: cfg.text,
      }}
    >
      {cfg.label}
    </span>
  )
}
