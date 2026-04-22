import { UrgencyLevel } from '../../types/lf410'

const CONFIG: Record<UrgencyLevel, { label: string; bg: string; text: string }> = {
  [UrgencyLevel.UT1]: { label: 'Khẩn',       bg: 'var(--ut1-bg)', text: 'var(--ut1-text)' },
  [UrgencyLevel.UT2]: { label: 'Quan trọng', bg: 'var(--ut2-bg)', text: 'var(--ut2-text)' },
  [UrgencyLevel.UT3]: { label: 'Vận hành',   bg: 'var(--ut3-bg)', text: 'var(--ut3-text)' },
}

export function UrgencyBadge({ level }: { level: UrgencyLevel }) {
  const cfg = CONFIG[level]
  return (
    <span
      role="status"
      aria-label={`Mức độ ưu tiên: ${cfg?.label ?? level}`}
      style={{
        display: 'inline-block',
        padding: '2px 8px',
        borderRadius: 4,
        fontSize: 11.5,
        fontWeight: 500,
        fontFamily: 'var(--font-body)',
        background: cfg?.bg ?? 'var(--s2)',
        color: cfg?.text ?? 'var(--text-2)',
      }}
    >
      {cfg?.label ?? level ?? '—'}
    </span>
  )
}
