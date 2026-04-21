import { useState, useEffect, useRef, useCallback } from 'react'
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
  { value: 'ALL', label: 'Tất cả' },
  { value: 'UT1', label: 'UT1' },
  { value: 'UT2', label: 'UT2' },
  { value: 'UT3', label: 'UT3' },
]

const COMPLEXITY_OPTIONS = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'L1', label: 'L1' },
  { value: 'L2', label: 'L2' },
  { value: 'L3', label: 'L3' },
  { value: 'L4', label: 'L4' },
]

const LEGAL_TYPE_OPTIONS = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'A_ASSET', label: 'Tài sản (A)' },
  { value: 'E_ENTITY', label: 'Pháp nhân (E)' },
  { value: 'L_LABOR', label: 'Lao động (L)' },
]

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

  const handleDropdownChange = (
    setter: (v: string) => void,
    key: string,
    value: string
  ) => {
    setter(value)
    const params = buildParams({ [key]: value })
    onFilterChange(params)
  }

  const handleSearchChange = (value: string) => {
    setSearch(value)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      const params = buildParams({ search: value })
      onFilterChange(params)
    }, 300)
  }

  const picOptions = employees.length > 0
    ? [{ value: 'ALL', label: 'Tất cả' }, ...employees.map((e) => ({ value: e.emp_id, label: e.emp_name }))]
    : [{ value: 'ALL', label: 'Tất cả' }, { value: 'NONE', label: 'Không có nhân sự' }]

  return (
    <div className="flex items-center gap-3 mb-4 flex-wrap">
      <select
        data-testid="filter-status"
        value={status}
        onChange={(e) => handleDropdownChange(setStatus, 'status', e.target.value)}
        className="border rounded px-2 py-1 text-sm"
      >
        {STATUS_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>

      <select
        data-testid="filter-urgency"
        value={urgency}
        onChange={(e) => handleDropdownChange(setUrgency, 'urgency', e.target.value)}
        className="border rounded px-2 py-1 text-sm"
      >
        {URGENCY_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>

      <select
        data-testid="filter-complexity"
        value={complexity}
        onChange={(e) => handleDropdownChange(setComplexity, 'complexity', e.target.value)}
        className="border rounded px-2 py-1 text-sm"
      >
        {COMPLEXITY_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>

      <select
        data-testid="filter-pic"
        value={pic}
        onChange={(e) => handleDropdownChange(setPic, 'pic', e.target.value)}
        className="border rounded px-2 py-1 text-sm"
      >
        {picOptions.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>

      <select
        data-testid="filter-legal-type"
        value={legalType}
        onChange={(e) => handleDropdownChange(setLegalType, 'legalType', e.target.value)}
        className="border rounded px-2 py-1 text-sm"
      >
        {LEGAL_TYPE_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>

      <input
        data-testid="filter-search"
        type="text"
        value={search}
        onChange={(e) => handleSearchChange(e.target.value)}
        placeholder="Tìm theo mã, tiêu đề..."
        className="border rounded px-2 py-1 text-sm w-48"
      />
    </div>
  )
}
