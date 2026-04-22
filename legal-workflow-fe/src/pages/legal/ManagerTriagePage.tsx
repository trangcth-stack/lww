import React, { useCallback, useEffect, useState } from 'react'
import {
  fetchTriageQueue,
  batchApprove,
  delegateApprove,
  extendDeadlineManager,
  getVacationMode,
  setVacationMode as apiSetVacationMode,
} from '../../api/legalApi'
import type { TriageCard, VacationModeStatus } from '../../api/legalApi'
import { PicDot } from '../../components/legal/QueueTable'

// ─── Palette ──────────────────────────────────────────────────────────────────
const UT_PALETTE: Record<string, { bg: string; text: string }> = {
  UT1: { bg: 'oklch(0.93 0.04 25)', text: 'oklch(0.42 0.18 25)' },
  UT2: { bg: 'oklch(0.93 0.05 55)', text: 'oklch(0.48 0.15 55)' },
  UT3: { bg: 'oklch(0.90 0.04 145)', text: 'oklch(0.40 0.12 145)' },
}

function fmtDate(iso: string | null) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  })
}

function daysSinceStr(iso: string | null): string {
  if (!iso) return '—'
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000)
  if (days === 0) return 'hôm nay'
  if (days === 1) return '1 ngày'
  return `${days} ngày`
}

// ─── Shared styles ─────────────────────────────────────────────────────────────
const labelStyle: React.CSSProperties = {
  display: 'block', fontSize: 11, fontWeight: 600,
  fontFamily: 'var(--font-mono)', color: 'var(--text-3)',
  textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6,
}

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '8px 10px', borderRadius: 7,
  border: '1px solid var(--border)', fontSize: 13,
  fontFamily: 'var(--font-body)', background: 'var(--s1)',
  color: 'var(--text-0)', boxSizing: 'border-box',
}

// ─── Shared button ─────────────────────────────────────────────────────────────
function Btn({
  children, onClick, variant = 'ghost', small = false, disabled = false,
}: {
  children: React.ReactNode
  onClick?: () => void
  variant?: 'ghost' | 'brand' | 'danger' | 'success'
  small?: boolean
  disabled?: boolean
}) {
  const palette: Record<string, React.CSSProperties> = {
    ghost:   { background: 'var(--s0)',            border: '1px solid var(--border)',               color: 'var(--text-1)' },
    brand:   { background: 'var(--brand)',          border: '1px solid var(--brand)',                color: '#fff' },
    danger:  { background: 'oklch(0.93 0.04 25)',   border: '1px solid oklch(0.82 0.08 25)',         color: 'oklch(0.42 0.18 25)' },
    success: { background: 'oklch(0.93 0.04 145)',  border: '1px solid oklch(0.82 0.08 145)',        color: 'oklch(0.40 0.14 145)' },
  }
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        padding: small ? '4px 10px' : '7px 13px',
        borderRadius: 7, fontSize: small ? 11 : 12, fontWeight: 600,
        fontFamily: 'var(--font-body)',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        display: 'inline-flex', alignItems: 'center', gap: 5,
        transition: 'opacity 0.12s', whiteSpace: 'nowrap',
        ...palette[variant],
      }}
    >
      {children}
    </button>
  )
}

// ─── VGT Status Bar ────────────────────────────────────────────────────────────
function VgtStatusBar({
  vacMode,
  queueCount,
  onToggleVacation,
}: {
  vacMode: VacationModeStatus | null
  queueCount: number
  onToggleVacation: () => void
}) {
  const suppressed = vacMode?.active ?? false
  const statusColor = suppressed ? 'oklch(0.48 0.15 55)' : 'oklch(0.40 0.14 145)'
  const statusBg    = suppressed ? 'oklch(0.93 0.05 55)' : 'oklch(0.93 0.04 145)'

  return (
    <div style={{
      padding: '9px 24px', background: 'var(--s1)',
      borderBottom: '1px solid var(--border)',
      display: 'flex', alignItems: 'center', gap: 16, flexShrink: 0,
    }}>
      {/* System badge */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 6,
        padding: '3px 9px', borderRadius: 5, background: statusBg, flexShrink: 0,
      }}>
        <span style={{ fontSize: 10 }}>{suppressed ? '⏸' : '▶'}</span>
        <span style={{
          fontSize: 11, fontWeight: 700, color: statusColor,
          fontFamily: 'var(--font-mono)', letterSpacing: '0.04em',
        }}>
          VGT {suppressed ? 'PAUSED' : 'ACTIVE'}
        </span>
      </div>

      {/* VGT-02 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
        <span style={{
          fontSize: 9, fontWeight: 700, fontFamily: 'var(--font-mono)',
          color: 'var(--text-3)', letterSpacing: '0.06em',
        }}>VGT-02</span>
        <span style={{
          fontSize: 11, color: suppressed ? 'var(--text-3)' : 'var(--text-2)',
          fontFamily: 'var(--font-body)',
        }}>
          {suppressed ? 'Inactivity monitor paused' : 'Inactivity monitor running'}
        </span>
      </div>

      <span style={{ color: 'var(--border)', fontSize: 14 }}>·</span>

      {/* VGT-03 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
        <span style={{
          fontSize: 9, fontWeight: 700, fontFamily: 'var(--font-mono)',
          color: 'var(--text-3)', letterSpacing: '0.06em',
        }}>VGT-03</span>
        <span style={{
          fontSize: 11, color: suppressed ? 'var(--text-3)' : 'var(--text-2)',
          fontFamily: 'var(--font-body)',
        }}>
          {suppressed
            ? 'Escalation engine paused'
            : `Escalation engine running · ${queueCount} in queue`}
        </span>
      </div>

      <div style={{ flex: 1 }} />

      {suppressed && vacMode?.until && (
        <span style={{
          fontSize: 11, color: 'oklch(0.48 0.15 55)',
          fontFamily: 'var(--font-body)',
        }}>
          Paused until {fmtDate(vacMode.until)}
        </span>
      )}

      <button
        onClick={onToggleVacation}
        style={{
          padding: '5px 12px', borderRadius: 6, fontSize: 11, fontWeight: 600,
          fontFamily: 'var(--font-body)', cursor: 'pointer',
          background: suppressed ? 'oklch(0.42 0.14 145)' : 'oklch(0.93 0.05 55)',
          color: suppressed ? '#fff' : 'oklch(0.48 0.15 55)',
          border: 'none', transition: 'opacity 0.12s',
        }}
        onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.opacity = '0.82' }}
        onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.opacity = '1' }}
      >
        {suppressed ? '▶ Resume monitoring' : '⏸ Vacation mode'}
      </button>
    </div>
  )
}

// ─── Triage Card ──────────────────────────────────────────────────────────────
function TriageCardItem({
  card, selected, onSelect, onApprove, onDelegate, onExtend,
}: {
  card: TriageCard
  selected: boolean
  onSelect: (id: string, checked: boolean) => void
  onApprove: (id: string) => void
  onDelegate: (id: string) => void
  onExtend: (id: string) => void
}) {
  const pal = UT_PALETTE[card.urgency_level] || UT_PALETTE.UT3
  const overdue = (card.days_remaining ?? 99) < 0
  const urgent  = (card.days_remaining ?? 99) <= 2 && (card.days_remaining ?? 99) >= 0

  return (
    <div style={{
      background: selected ? 'var(--brand-subtle)' : 'var(--s0)',
      border: `1px solid ${selected ? 'var(--brand-light)' : 'var(--border)'}`,
      borderRadius: 10,
      padding: '14px 16px',
      boxShadow: selected
        ? '0 0 0 2px var(--brand-muted)'
        : '0 1px 3px oklch(0.18 0.018 89 / 0.05)',
      transition: 'box-shadow 0.12s, border-color 0.12s',
    }}>
      {/* Top row: checkbox + UT pill + task code + wait badge */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 9 }}>
        <input
          type="checkbox"
          checked={selected}
          onChange={(e) => onSelect(card.tsi_id, e.target.checked)}
          style={{ width: 15, height: 15, accentColor: 'var(--brand)', cursor: 'pointer', flexShrink: 0 }}
        />
        <span style={{
          fontSize: 9, fontWeight: 700, padding: '2px 6px', borderRadius: 3,
          background: pal.bg, color: pal.text,
          fontFamily: 'var(--font-mono)', letterSpacing: '0.3px', flexShrink: 0,
        }}>
          {card.urgency_level}
        </span>
        <span style={{
          fontSize: 10, fontWeight: 600, color: 'var(--text-3)',
          fontFamily: 'var(--font-mono)',
        }}>
          {card.task_code}
        </span>
        <div style={{ flex: 1 }} />
        <span style={{
          fontSize: 10, fontFamily: 'var(--font-mono)',
          color: 'oklch(0.48 0.15 55)',
          padding: '2px 7px', borderRadius: 4,
          background: 'oklch(0.93 0.05 55)',
          fontWeight: 600,
        }}>
          Chờ {daysSinceStr(card.awaiting_approval_since)}
        </span>
      </div>

      {/* Title */}
      <div style={{
        fontSize: 14, fontWeight: 600, color: 'var(--text-0)',
        fontFamily: 'var(--font-body)', lineHeight: 1.35, marginBottom: 5,
      }}>
        {card.title}
      </div>

      {/* Triage title — context from template */}
      {card.triage_title && (
        <div style={{
          fontSize: 12, color: 'var(--text-2)', fontFamily: 'var(--font-body)',
          lineHeight: 1.4, marginBottom: 6, fontStyle: 'italic',
        }}>
          {card.triage_title}
        </div>
      )}

      {/* Urgency note */}
      {card.urgency_note && (
        <div style={{
          fontSize: 11, color: 'var(--text-3)', fontFamily: 'var(--font-body)',
          lineHeight: 1.4, marginBottom: 6,
        }}>
          {card.urgency_note}
        </div>
      )}

      {/* Stakes */}
      {card.stakes_summary && (
        <div style={{
          fontSize: 11, color: 'var(--text-2)', fontFamily: 'var(--font-body)',
          lineHeight: 1.4, marginBottom: 12,
          padding: '6px 10px', borderRadius: 6,
          background: 'var(--s2)',
        }}>
          {card.stakes_summary}
        </div>
      )}

      {/* Bottom row: PIC + DDL + actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <PicDot picName={card.pic_name} assignedTo={card.assigned_to} size={18} />
        <span style={{ fontSize: 11, color: 'var(--text-2)', fontFamily: 'var(--font-body)' }}>
          {card.pic_name || 'Unassigned'}
        </span>

        {card.due_date && (
          <>
            <span style={{ color: 'var(--border)' }}>·</span>
            <span style={{
              fontSize: 11, fontFamily: 'var(--font-mono)',
              color: overdue ? 'oklch(0.42 0.18 25)'
                : urgent   ? 'oklch(0.48 0.15 55)'
                : 'var(--text-3)',
              fontWeight: (overdue || urgent) ? 700 : 400,
            }}>
              {fmtDate(card.due_date)}
              {card.days_remaining !== null && (
                <span style={{ marginLeft: 5, opacity: 0.8 }}>
                  {overdue
                    ? `(${Math.abs(card.days_remaining)}d overdue)`
                    : `(${card.days_remaining}d)`}
                </span>
              )}
            </span>
          </>
        )}

        <div style={{ flex: 1 }} />

        <Btn small variant="success" onClick={() => onApprove(card.tsi_id)}>
          ✓ Approve
        </Btn>
        <Btn small variant="ghost" onClick={() => onDelegate(card.tsi_id)}>
          ↗ Delegate
        </Btn>
        <Btn small variant="ghost" onClick={() => onExtend(card.tsi_id)}>
          📅 Extend DDL
        </Btn>
      </div>
    </div>
  )
}

// ─── Vacation Modal ────────────────────────────────────────────────────────────
function VacationModal({
  vacMode, onClose, onSave,
}: {
  vacMode: VacationModeStatus | null
  onClose: () => void
  onSave: (until: string | null) => Promise<void>
}) {
  const [date, setDate] = useState(vacMode?.until ? vacMode.until.split('T')[0] : '')
  const [saving, setSaving] = useState(false)

  const handleSet = async () => {
    if (!date) return
    setSaving(true)
    try { await onSave(date) } finally { setSaving(false) }
  }

  const handleClear = async () => {
    setSaving(true)
    try { await onSave(null) } finally { setSaving(false) }
  }

  return (
    <div style={{
      position: 'fixed', inset: 0,
      background: 'oklch(0.08 0.01 89 / 0.55)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200,
    }} onClick={onClose}>
      <div style={{
        background: 'var(--s0)', borderRadius: 12, padding: '24px',
        width: 380, border: '1px solid var(--border)',
        boxShadow: '0 8px 40px oklch(0.08 0.01 89 / 0.25)',
      }} onClick={(e) => e.stopPropagation()}>
        <h3 style={{
          margin: '0 0 6px', fontFamily: 'var(--font-display)',
          fontSize: 16, fontWeight: 700, color: 'var(--text-0)',
        }}>
          Vacation Mode
        </h3>
        <p style={{
          margin: '0 0 18px', fontSize: 12, color: 'var(--text-3)',
          fontFamily: 'var(--font-body)', lineHeight: 1.5,
        }}>
          VGT-02 (inactivity alerts) và VGT-03 (escalation) sẽ tạm dừng đến ngày được chọn.
        </p>

        {vacMode?.active && vacMode.until && (
          <div style={{
            padding: '8px 12px', borderRadius: 7, marginBottom: 14,
            background: 'oklch(0.93 0.05 55)', fontSize: 12,
            color: 'oklch(0.48 0.15 55)', fontFamily: 'var(--font-body)',
          }}>
            Đang tạm dừng đến {fmtDate(vacMode.until)}
          </div>
        )}

        <div style={{ marginBottom: 18 }}>
          <label style={labelStyle}>Tạm dừng đến ngày</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            min={new Date().toISOString().split('T')[0]}
            style={inputStyle}
          />
        </div>

        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          {vacMode?.active && (
            <Btn variant="danger" onClick={handleClear} disabled={saving}>
              ✕ Clear vacation
            </Btn>
          )}
          <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
          <Btn variant="brand" onClick={handleSet} disabled={!date || saving}>
            {saving ? 'Saving…' : '⏸ Set vacation'}
          </Btn>
        </div>
      </div>
    </div>
  )
}

// ─── Delegate Modal ────────────────────────────────────────────────────────────
function DelegateModal({
  tsiId, onClose, onSave,
}: {
  tsiId: string
  onClose: () => void
  onSave: (tsiId: string, delegateTo: string, notes: string) => Promise<void>
}) {
  const [delegateTo, setDelegateTo] = useState('')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    if (!delegateTo.trim()) return
    setSaving(true)
    try { await onSave(tsiId, delegateTo.trim(), notes) } finally { setSaving(false) }
  }

  return (
    <div style={{
      position: 'fixed', inset: 0,
      background: 'oklch(0.08 0.01 89 / 0.55)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200,
    }} onClick={onClose}>
      <div style={{
        background: 'var(--s0)', borderRadius: 12, padding: '24px',
        width: 400, border: '1px solid var(--border)',
        boxShadow: '0 8px 40px oklch(0.08 0.01 89 / 0.25)',
      }} onClick={(e) => e.stopPropagation()}>
        <h3 style={{
          margin: '0 0 6px', fontFamily: 'var(--font-display)',
          fontSize: 16, fontWeight: 700, color: 'var(--text-0)',
        }}>
          Delegate Approval
        </h3>
        <p style={{
          margin: '0 0 18px', fontSize: 12, color: 'var(--text-3)',
          fontFamily: 'var(--font-body)', lineHeight: 1.5,
        }}>
          Chuyển quyền approve task này cho người khác trong team.
        </p>

        <div style={{ marginBottom: 14 }}>
          <label style={labelStyle}>Delegate to (Employee ID)</label>
          <input
            type="text"
            placeholder="e.g. EMP001"
            value={delegateTo}
            onChange={(e) => setDelegateTo(e.target.value)}
            style={inputStyle}
            autoFocus
          />
        </div>

        <div style={{ marginBottom: 18 }}>
          <label style={labelStyle}>Ghi chú (optional)</label>
          <textarea
            rows={2}
            placeholder="Lý do delegate..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            style={{ ...inputStyle, resize: 'vertical' }}
          />
        </div>

        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
          <Btn variant="brand" onClick={handleSave} disabled={!delegateTo.trim() || saving}>
            {saving ? 'Delegating…' : '↗ Delegate'}
          </Btn>
        </div>
      </div>
    </div>
  )
}

// ─── Extend Modal ──────────────────────────────────────────────────────────────
function ExtendModal({
  tsiId, currentDue, onClose, onSave,
}: {
  tsiId: string
  currentDue: string | null
  onClose: () => void
  onSave: (tsiId: string, newDue: string, reason: string) => Promise<void>
}) {
  const [newDue, setNewDue] = useState(currentDue ? currentDue.split('T')[0] : '')
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    if (!newDue) return
    setSaving(true)
    try { await onSave(tsiId, newDue, reason) } finally { setSaving(false) }
  }

  return (
    <div style={{
      position: 'fixed', inset: 0,
      background: 'oklch(0.08 0.01 89 / 0.55)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200,
    }} onClick={onClose}>
      <div style={{
        background: 'var(--s0)', borderRadius: 12, padding: '24px',
        width: 400, border: '1px solid var(--border)',
        boxShadow: '0 8px 40px oklch(0.08 0.01 89 / 0.25)',
      }} onClick={(e) => e.stopPropagation()}>
        <h3 style={{
          margin: '0 0 6px', fontFamily: 'var(--font-display)',
          fontSize: 16, fontWeight: 700, color: 'var(--text-0)',
        }}>
          Extend Deadline
        </h3>
        {currentDue && (
          <p style={{
            margin: '0 0 16px', fontSize: 12, color: 'var(--text-3)',
            fontFamily: 'var(--font-body)',
          }}>
            Deadline hiện tại: {fmtDate(currentDue)}
          </p>
        )}

        <div style={{ marginBottom: 14 }}>
          <label style={labelStyle}>Deadline mới</label>
          <input
            type="date"
            value={newDue}
            onChange={(e) => setNewDue(e.target.value)}
            min={new Date().toISOString().split('T')[0]}
            style={inputStyle}
            autoFocus
          />
        </div>

        <div style={{ marginBottom: 18 }}>
          <label style={labelStyle}>Lý do (optional)</label>
          <textarea
            rows={2}
            placeholder="Reason for extending..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            style={{ ...inputStyle, resize: 'vertical' }}
          />
        </div>

        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
          <Btn variant="brand" onClick={handleSave} disabled={!newDue || saving}>
            {saving ? 'Saving…' : '📅 Extend'}
          </Btn>
        </div>
      </div>
    </div>
  )
}

// ─── Main Page ─────────────────────────────────────────────────────────────────
export function ManagerTriagePage() {
  const [queue, setQueue] = useState<TriageCard[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [vacMode, setVacMode] = useState<VacationModeStatus | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [batchNotes, setBatchNotes] = useState('')
  const [approving, setApproving] = useState(false)

  const [vacModal, setVacModal] = useState(false)
  const [delegateTarget, setDelegateTarget] = useState<string | null>(null)
  const [extendTarget, setExtendTarget] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [q, vm] = await Promise.all([fetchTriageQueue(), getVacationMode()])
      setQueue(q)
      setVacMode(vm)
    } catch {
      setError('Không thể tải triage queue')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const handleSelect = (id: string, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })
  }

  const handleSelectAll = () => {
    setSelectedIds(
      selectedIds.size === queue.length
        ? new Set()
        : new Set(queue.map((c) => c.tsi_id))
    )
  }

  const handleApprove = async (tsiId: string) => {
    setApproving(true)
    try { await batchApprove([tsiId]); await load() }
    finally { setApproving(false) }
  }

  const handleBatchApprove = async () => {
    if (selectedIds.size === 0) return
    setApproving(true)
    try {
      await batchApprove(Array.from(selectedIds), batchNotes || undefined)
      setSelectedIds(new Set())
      setBatchNotes('')
      await load()
    } finally {
      setApproving(false)
    }
  }

  const handleDelegate = async (tsiId: string, delegateTo: string, notes: string) => {
    await delegateApprove(tsiId, delegateTo, notes || undefined)
    setDelegateTarget(null)
    await load()
  }

  const handleExtend = async (tsiId: string, newDue: string, reason: string) => {
    await extendDeadlineManager(tsiId, newDue, reason || undefined)
    setExtendTarget(null)
    await load()
  }

  const handleVacationSave = async (until: string | null) => {
    const result = await apiSetVacationMode(until)
    setVacMode(result)
    setVacModal(false)
  }

  const extendCard = extendTarget ? queue.find((c) => c.tsi_id === extendTarget) ?? null : null
  const allSelected = queue.length > 0 && selectedIds.size === queue.length

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
      {/* Top bar */}
      <div style={{
        padding: '16px 24px 14px', borderBottom: '1px solid var(--border)',
        flexShrink: 0, background: 'var(--s0)',
        display: 'flex', alignItems: 'center', gap: 12,
      }}>
        <div>
          <h1 style={{
            fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 700,
            color: 'var(--text-0)', letterSpacing: '-0.02em', margin: 0,
          }}>
            Manager Triage
          </h1>
          <p style={{
            margin: '2px 0 0', fontSize: 12, color: 'var(--text-3)',
            fontFamily: 'var(--font-body)',
          }}>
            Tasks waiting for COO approval
          </p>
        </div>
        {!loading && (
          <span style={{
            fontSize: 12, color: 'var(--text-3)',
            fontFamily: 'var(--font-mono)',
          }}>
            {queue.length} in queue
          </span>
        )}
        <div style={{ flex: 1 }} />
        <button
          onClick={load}
          style={{
            padding: '6px 12px', borderRadius: 7, fontSize: 12, fontWeight: 500,
            fontFamily: 'var(--font-body)', background: 'var(--s1)',
            border: '1px solid var(--border)', cursor: 'pointer',
            color: 'var(--text-2)', transition: 'background 0.12s',
          }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'var(--s2)' }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'var(--s1)' }}
        >
          ↻ Refresh
        </button>
      </div>

      {/* VGT Status bar */}
      <VgtStatusBar
        vacMode={vacMode}
        queueCount={queue.length}
        onToggleVacation={() => setVacModal(true)}
      />

      {/* Batch toolbar — visible when tasks selected */}
      {selectedIds.size > 0 && (
        <div style={{
          padding: '10px 24px', background: 'var(--brand-subtle)',
          borderBottom: '1px solid var(--brand-light)',
          display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0,
        }}>
          <span style={{
            fontSize: 12, fontWeight: 600, color: 'var(--text-0)',
            fontFamily: 'var(--font-body)', flexShrink: 0,
          }}>
            {selectedIds.size} selected
          </span>
          <input
            type="text"
            placeholder="Approval note (optional)..."
            value={batchNotes}
            onChange={(e) => setBatchNotes(e.target.value)}
            style={{
              flex: 1, maxWidth: 360, padding: '5px 10px', borderRadius: 6,
              border: '1px solid var(--border)', fontSize: 12,
              fontFamily: 'var(--font-body)', background: 'var(--s0)',
              color: 'var(--text-0)',
            }}
          />
          <Btn variant="success" onClick={handleBatchApprove} disabled={approving}>
            {approving ? 'Approving…' : `✓ Approve ${selectedIds.size} tasks`}
          </Btn>
          <Btn variant="ghost" onClick={() => setSelectedIds(new Set())}>
            ✕ Deselect
          </Btn>
        </div>
      )}

      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 24px' }}>

        {loading && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[1, 2, 3].map((n) => (
              <div key={n} style={{
                height: 120, borderRadius: 10, background: 'var(--s2)',
                opacity: 0.6,
              }} />
            ))}
          </div>
        )}

        {error && !loading && (
          <div style={{ textAlign: 'center', padding: '48px 24px' }}>
            <p style={{
              color: 'oklch(0.42 0.18 25)', fontSize: 13,
              margin: '0 0 12px', fontFamily: 'var(--font-body)',
            }}>
              ⚠️ {error}
            </p>
            <Btn variant="ghost" onClick={load}>↻ Retry</Btn>
          </div>
        )}

        {!loading && !error && queue.length === 0 && (
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            justifyContent: 'center', padding: '72px 24px',
            color: 'var(--text-3)', textAlign: 'center',
          }}>
            <div style={{ fontSize: 40, marginBottom: 14, opacity: 0.35 }}>✅</div>
            <p style={{
              margin: '0 0 5px', fontSize: 14, fontWeight: 600,
              color: 'var(--text-1)', fontFamily: 'var(--font-body)',
            }}>
              Queue trống
            </p>
            <p style={{
              margin: 0, fontSize: 12, color: 'var(--text-3)',
              fontFamily: 'var(--font-body)',
            }}>
              Không có task nào đang chờ approve.
            </p>
          </div>
        )}

        {!loading && !error && queue.length > 0 && (
          <>
            {/* Select-all header */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              marginBottom: 12, paddingBottom: 10,
              borderBottom: '1px solid var(--border)',
            }}>
              <input
                type="checkbox"
                checked={allSelected}
                onChange={handleSelectAll}
                style={{ width: 15, height: 15, accentColor: 'var(--brand)', cursor: 'pointer' }}
              />
              <span style={{
                fontSize: 12, color: 'var(--text-3)', fontFamily: 'var(--font-body)',
              }}>
                Select all ({queue.length})
              </span>
            </div>

            {/* Card list */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {queue.map((card) => (
                <TriageCardItem
                  key={card.tsi_id}
                  card={card}
                  selected={selectedIds.has(card.tsi_id)}
                  onSelect={handleSelect}
                  onApprove={handleApprove}
                  onDelegate={(id) => setDelegateTarget(id)}
                  onExtend={(id) => setExtendTarget(id)}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Modals */}
      {vacModal && (
        <VacationModal
          vacMode={vacMode}
          onClose={() => setVacModal(false)}
          onSave={handleVacationSave}
        />
      )}
      {delegateTarget && (
        <DelegateModal
          tsiId={delegateTarget}
          onClose={() => setDelegateTarget(null)}
          onSave={handleDelegate}
        />
      )}
      {extendTarget && extendCard && (
        <ExtendModal
          tsiId={extendTarget}
          currentDue={extendCard.due_date}
          onClose={() => setExtendTarget(null)}
          onSave={handleExtend}
        />
      )}
    </div>
  )
}
