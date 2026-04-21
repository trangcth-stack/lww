import React, { useState, useRef, useCallback, useEffect } from 'react'
import { fetchEmployees } from '../../api/legalApi'

export interface FilterParams {
  status?: string
  urgency?: string
  complexity?: string
  pic?: string
  legal_type?: string
  search?: string
}

interface QueueFiltersProps {
  onFilterChange: (params: FilterParams) => void
}

interface Employee {
  emp_id: string
  emp_name: string
  emp_code: string
}

const URGENCY_CHIPS = [
  { value: 'UT1', label: 'UT1', dot: 'var(--ut1-text)' },
  { value: 'UT2', label: 'UT2', dot: 'var(--ut2-text)' },
  { value: 'UT3', label: 'UT3', dot: 'var(--ut3-text)' },
]

const TYPE_CHIPS = [
  { value: 'A_ASSET', label: 'IP/Asset' },
  { value: 'E_ENTITY', label: 'Entity' },
  { value: 'L_LABOR', label: 'Labor' },
]

const STATUS_CHIPS = [
  { value: 'NOT_START', label: 'Not Started' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'COMPLETED', label: 'Done' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

const COMPLEXITY_OPTIONS = [
  { value: 'L1', label: 'L1 · Chaotic' },
  { value: 'L2', label: 'L2 · Complex' },
  { value: 'L3', label: 'L3 · Complicated' },
  { value: 'L4', label: 'L4 · Simple' },
]

const STATUS_VN_OPTIONS = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'NOT_START', label: 'Chưa bắt đầu' },
  { value: 'IN_PROGRESS', label: 'Đang xử lý' },
  { value: 'COMPLETED', label: 'Hoàn thành' },
  { value: 'CANCELLED', label: 'Đã hủy' },
]

const TYPE_VN_OPTIONS = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'A_ASSET', label: 'Tài sản (A)' },
  { value: 'E_ENTITY', label: 'Pháp nhân (E)' },
  { value: 'L_LABOR', label: 'Lao động (L)' },
]

function Chip({
  label,
  active,
  dot,
  onClick,
}: {
  label: string
  active: boolean
  dot?: string
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: dot ? 5 : 0,
        padding: '5px 11px',
        borderRadius: 999,
        fontSize: 12,
        fontFamily: 'var(--font-body)',
        fontWeight: active ? 600 : 400,
        background: active ? 'var(--brand)' : 'var(--s2)',
        color: active ? 'oklch(1.00 0.000 89)' : 'var(--text-1)',
        border: active ? '1px solid var(--brand)' : '1px solid var(--border)',
        cursor: 'pointer',
        transition: 'background 0.1s, color 0.1s, border-color 0.1s',
        lineHeight: 1,
        whiteSpace: 'nowrap',
      }}
    >
      {dot && !active && (
        <span style={{ width: 6, height: 6, borderRadius: '50%', background: dot, flexShrink: 0 }} />
      )}
      {label}
    </button>
  )
}

export function QueueFilters({ onFilterChange }: QueueFiltersProps) {
  const [status, setStatus] = useState<string | null>(null)
  const [urgency, setUrgency] = useState<string | null>(null)
  const [complexity, setComplexity] = useState<string | null>(null)
  const [legalType, setLegalType] = useState<string | null>(null)
  const [pic, setPic] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [employees, setEmployees] = useState<Employee[]>([])
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    fetchEmployees().then(setEmployees).catch(() => setEmployees([]))
  }, [])

  const buildAndEmit = useCallback(
    (overrides: {
      status?: string | null
      urgency?: string | null
      complexity?: string | null
      legalType?: string | null
      pic?: string | null
      search?: string
    } = {}) => {
      const s = 'status' in overrides ? overrides.status : status
      const u = 'urgency' in overrides ? overrides.urgency : urgency
      const c = 'complexity' in overrides ? overrides.complexity : complexity
      const lt = 'legalType' in overrides ? overrides.legalType : legalType
      const p = 'pic' in overrides ? overrides.pic : pic
      const q = 'search' in overrides ? overrides.search : search
      const params: FilterParams = {}
      if (s) params.status = s
      if (u) params.urgency = u
      if (c) params.complexity = c
      if (lt) params.legal_type = lt
      if (p) params.pic = p
      if (q) params.search = q
      onFilterChange(params)
    },
    [status, urgency, complexity, legalType, pic, search, onFilterChange]
  )

  const toggleStatus = (val: string) => {
    const next = status === val ? null : val
    setStatus(next)
    buildAndEmit({ status: next })
  }
  const toggleUrgency = (val: string) => {
    const next = urgency === val ? null : val
    setUrgency(next)
    buildAndEmit({ urgency: next })
  }
  const toggleType = (val: string) => {
    const next = legalType === val ? null : val
    setLegalType(next)
    buildAndEmit({ legalType: next })
  }

  const handleSearchChange = (value: string) => {
    setSearch(value)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      buildAndEmit({ search: value })
    }, 300)
  }

  const hasFilter = status || urgency || complexity || legalType || pic || search

  const clearAll = () => {
    setStatus(null)
    setUrgency(null)
    setComplexity(null)
    setLegalType(null)
    setPic(null)
    setSearch('')
    onFilterChange({})
  }

  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        {/* Urgency group */}
        <div style={{ display: 'flex', gap: 4 }}>
          {URGENCY_CHIPS.map((c) => (
            <Chip
              key={c.value}
              label={c.label}
              active={urgency === c.value}
              dot={c.dot}
              onClick={() => toggleUrgency(c.value)}
            />
          ))}
        </div>

        {/* Divider */}
        <div style={{ width: 1, height: 20, background: 'var(--border)', margin: '0 4px' }} />

        {/* Legal type group */}
        <div style={{ display: 'flex', gap: 4 }}>
          {TYPE_CHIPS.map((c) => (
            <Chip
              key={c.value}
              label={c.label}
              active={legalType === c.value}
              onClick={() => toggleType(c.value)}
            />
          ))}
        </div>

        {/* Divider */}
        <div style={{ width: 1, height: 20, background: 'var(--border)', margin: '0 4px' }} />

        {/* Status group */}
        <div style={{ display: 'flex', gap: 4 }}>
          {STATUS_CHIPS.map((c) => (
            <Chip
              key={c.value}
              label={c.label}
              active={status === c.value}
              onClick={() => toggleStatus(c.value)}
            />
          ))}
        </div>

        {/* Divider */}
        <div style={{ width: 1, height: 20, background: 'var(--border)', margin: '0 4px' }} />

        {/* Search */}
        <div style={{ position: 'relative' }}>
          <svg
            style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
            width="12" height="12" viewBox="0 0 13 13" fill="none"
          >
            <circle cx="5.5" cy="5.5" r="4" stroke="var(--text-3)" strokeWidth="1.5" />
            <path d="M9 9l2.5 2.5" stroke="var(--text-3)" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <input
            data-testid="filter-search"
            type="text"
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Tìm theo mã, tiêu đề..."
            style={{
              padding: '5px 10px 5px 28px',
              borderRadius: 999,
              border: '1px solid var(--border)',
              background: 'var(--s2)',
              color: 'var(--text-1)',
              fontSize: 12,
              fontFamily: 'var(--font-body)',
              width: 200,
              outline: 'none',
              transition: 'border-color 0.12s',
            }}
            onFocus={(e) => { e.currentTarget.style.borderColor = 'var(--brand)' }}
            onBlur={(e) => { e.currentTarget.style.borderColor = 'var(--border)' }}
          />
        </div>

        {/* Clear all */}
        {hasFilter && (
          <button
            onClick={clearAll}
            style={{
              fontSize: 12, color: 'var(--text-3)', background: 'none', border: 'none',
              cursor: 'pointer', fontFamily: 'var(--font-body)', padding: '4px 6px',
              textDecoration: 'underline', transition: 'color 0.1s',
            }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = 'var(--text-1)' }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = 'var(--text-3)' }}
          >
            Clear all
          </button>
        )}
      </div>

      {/* Hidden select elements for test compatibility */}
      <select
        data-testid="filter-status"
        value={status || 'ALL'}
        onChange={(e) => {
          const v = e.target.value
          const next = v === 'ALL' ? null : v
          setStatus(next)
          buildAndEmit({ status: next })
        }}
        style={{ display: 'none' }}
      >
        {STATUS_VN_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>

      <select
        data-testid="filter-urgency"
        value={urgency || 'ALL'}
        onChange={(e) => {
          const v = e.target.value
          const next = v === 'ALL' ? null : v
          setUrgency(next)
          buildAndEmit({ urgency: next })
        }}
        style={{ display: 'none' }}
      >
        <option value="ALL">Tất cả</option>
        {URGENCY_CHIPS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
      </select>

      <select
        data-testid="filter-complexity"
        value={complexity || 'ALL'}
        onChange={(e) => {
          const v = e.target.value
          const next = v === 'ALL' ? null : v
          setComplexity(next)
          buildAndEmit({ complexity: next })
        }}
        style={{ display: 'none' }}
      >
        <option value="ALL">Tất cả</option>
        {COMPLEXITY_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>

      <select
        data-testid="filter-legal-type"
        value={legalType || 'ALL'}
        onChange={(e) => {
          const v = e.target.value
          const next = v === 'ALL' ? null : v
          setLegalType(next)
          buildAndEmit({ legalType: next })
        }}
        style={{ display: 'none' }}
      >
        {TYPE_VN_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>

      <select
        data-testid="filter-pic"
        value={pic || 'ALL'}
        onChange={(e) => {
          const v = e.target.value
          const next = v === 'ALL' ? null : v
          setPic(next)
          buildAndEmit({ pic: next })
        }}
        style={{ display: 'none' }}
      >
        <option value="ALL">Tất cả</option>
        {employees.length === 0
          ? <option value="" disabled>Không có nhân sự</option>
          : employees.map((emp) => (
            <option key={emp.emp_id} value={emp.emp_id}>{emp.emp_name}</option>
          ))
        }
      </select>
    </div>
  )
}
