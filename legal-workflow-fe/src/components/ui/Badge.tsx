import { getStatus, getCategory } from '../../config/ui'

export function StatusBadge({ status }: { status: string }) {
  const s = getStatus(status)
  return (
    <span className="inline-flex items-center whitespace-nowrap" style={{ height:22, padding:'3px 10px', borderRadius:6, fontSize:12, fontWeight:600, background: s.bg, color: s.color, gap: 6 }}>
      <span className="w-[6px] h-[6px] rounded-full shrink-0" style={{ background: s.dot }} />
      {s.label}
    </span>
  )
}

export function TypeBadge({ type }: { type: string }) {
  const c = getCategory(type)
  return (
    <span className="inline-flex items-center h-[26px] px-2.5 rounded-lg text-[12px] font-medium whitespace-nowrap" style={{ background: c.bg, color: c.color, gap: 5 }}>
      <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d={c.iconPath} /></svg>
      {c.label}
    </span>
  )
}
