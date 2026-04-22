import { ComplexityLevel } from '../../types/lf410'

const CONFIG: Record<ComplexityLevel, { label: string; bg: string; text: string }> = {
  [ComplexityLevel.L1]: { label: 'L1 · Chaotic',     bg: 'var(--ut1-bg)',      text: 'var(--ut1-text)' },
  [ComplexityLevel.L2]: { label: 'L2 · Complex',     bg: 'var(--ut2-bg)',      text: 'var(--ut2-text)' },
  [ComplexityLevel.L3]: { label: 'L3 · Complicated', bg: 'var(--ut3-bg)',      text: 'var(--ut3-text)' },
  [ComplexityLevel.L4]: { label: 'L4 · Simple',      bg: 'var(--accent-muted)', text: 'var(--accent)' },
}

export function ComplexityBadge({ level }: { level: ComplexityLevel }) {
  const cfg = CONFIG[level]
  return (
    <span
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
      {cfg?.label ?? level}
    </span>
  )
}
