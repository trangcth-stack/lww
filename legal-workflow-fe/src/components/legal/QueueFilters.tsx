import React, { useState, useEffect, useRef, useCallback } from 'react'
import { fetchEmployees } from '../../api/legalApi'
import type { EMP } from '../../types/lf410'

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

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'NOT_START', label: 'Chưa bắt đầu' },
  { value: 'IN_PROGRESS', label: 'Đang xử lý' },
  { value: 'COMPLETED', label: 'Hoàn thành' },
  { value: 'CANCELLED', label: 'Đã hủy' },
]

const URGENCY_OPTIONS = [
  { value: 'ALL', label: 'Độ khẩn' },
  { value: 'UT1', label: 'UT1 — Khẩn' },
  { value: 'UT2', label: 'UT2 — Quan trọng' },
  { value: 'UT3', label: 'UT3 — Vận hành' },
]

const COMPLEXITY_OPTIONS = [
  { value: 'ALL', label: 'Độ phức tạp' },
  { value: 'L1', label: 'L1 — Chaotic' },
  { value: 'L2', label: 'L2 — Complex' },
  { value: 'L3', label: 'L3 — Complicated' },
  { value: 'L4', label: 'L4 — Simple' },
]

const LEGAL_TYPE_OPTIONS = [
  { value: 'ALL', label: 'Loại' },
  { value: 'A_ASSET', label: 'A — Tài sản' },
  { value: 'E_ENTITY', label: 'E — Pháp nhân' },
  { value: 'L_LABOR', label: 'L — Lao động' },
]

const selectStyle: React.CSSProperties = {
  padding: '6px 10px',
  borderRadius: 6,
  border: '1px solid var(--border)',
  background: 'var(--s0)',
  color: 'var(--text-1)',
  fontSize: 13,
  fontFamily: 'var(--font-body)',
  cursor: 'pointer',
  appearance: 'none',
  WebkitAppearance: 'none',
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%23999' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E")`,
  backgroundRepeat: 'no-repeat',
  backgroundPosition: 'right 8px center',
  paddingRight: 26,
  outline: 'none',
  transition: 'border-color 0.12s',
}

export function QueueFilters({ onFilterChange }: QueueFiltersProps) {
  const [status, setStatus] = useState('ALL')
  const [urgency, setUrgency] = useState('ALL')
  const [complexity, setComplexity] = useState('ALL')
  const [pic, setPic] = useState('ALL')
  const [legalType, setLegalType] = useState('ALL')
  const [search, setSearch] = useState('')
  const [employees, setEmployees] = useState<EMP[]>([])
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    fetchEmployees().then(setEmployees).catch(() => setEmployees([]))
  }, [])

  const buildParams = useCallback(
    (overrides: Partial<{ status: string; urgency: string; complexity: string; pic: string; legalType: string; search: string }> = {}) => {
      const s = overrides.status ?? status
      const u = overrides.urgency ?? urgency
      const c = overrides.complexity ?? complexity
      const p = overrides.pic ?? pic
      const lt = overrides.legalType ?? legalType
      const q = overrides.search ?? search
      const params: FilterParams = {}
      if (s !== 'ALL') params.status = s
      if (u !== 'ALL') params.urgency = u
      if (c !== 'ALL') params.complexity = c
      if (p !== 'ALL') params.pic = p
      if (lt !== 'ALL') params.legal_type = lt
      if (q) params.search = q
      return params
    },
    [status, urgency, complexity, pic, legalType, search]
  )

  const handleDropdownChange = (setter: (v: string) => void, key: string, value: string) => {
    setter(value)
    onFilterChange(buildParams({ [key]: value }))
  }

  const handleSearchChange = (value: string) => {
    setSearch(value)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      onFilterChange(buildParams({ search: value }))
    }, 300)
  }

  const picOptions = [
    { value: 'ALL', label: 'PIC' },
    ...(employees.length > 0
      ? employees.map((e) => ({ value: e.emp_id, label: e.emp_name }))
      : [{ value: 'NONE', label: 'Không có nhân sự' }]
    ),
  ]

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
      <select
        data-testid="filter-status"
        value={status}
        onChange={(e) => handleDropdownChange(setStatus, 'status', e.target.value)}
        style={selectStyle}
      >
        {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>

      <select
        data-testid="filter-urgency"
        value={urgency}
        onChange={(e) => handleDropdownChange(setUrgency, 'urgency', e.target.value)}
        style={selectStyle}
      >
        {URGENCY_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>

      <select
        data-testid="filter-complexity"
        value={complexity}
        onChange={(e) => handleDropdownChange(setComplexity, 'complexity', e.target.value)}
        style={selectStyle}
      >
        {COMPLEXITY_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>

      <select
        data-testid="filter-pic"
        value={pic}
        onChange={(e) => handleDropdownChange(setPic, 'pic', e.target.value)}
        style={selectStyle}
      >
        {picOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>

      <select
        data-testid="filter-legal-type"
        value={legalType}
        onChange={(e) => handleDropdownChange(setLegalType, 'legalType', e.target.value)}
        style={selectStyle}
      >
        {LEGAL_TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>

      {/* Divider */}
      <div style={{ width: 1, height: 22, background: 'var(--border)', margin: '0 2px' }} />

      {/* Search */}
      <div style={{ position: 'relative' }}>
        <svg
          style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
          width="13" height="13" viewBox="0 0 13 13" fill="none"
        >
          <circle cx="5.5" cy="5.5" r="4" stroke="var(--text-3)" strokeWidth="1.5" />
          <path d="M9 9l2.5 2.5" stroke="var(--text-3)" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <input
          data-testid="filter-search"
          type="text"
          value={search}
          onChange={(e) => handleSearchChange(e.target.value)}
          placeholder="Tìm mã, tiêu đề…"
          style={{
            ...selectStyle,
            paddingLeft: 28,
            paddingRight: 10,
            width: 188,
            backgroundImage: 'none',
          }}
        />
      </div>
    </div>
  )
}
