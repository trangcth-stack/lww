import React, { useEffect, useState } from 'react'
import { useAuthStore } from '../../stores/auth.store'
import { fetchARLRules, createARL, updateARL, deleteARL, fetchEmployees } from '../../api/legalApi'
import { ARLEditDialog } from '../../components/legal/arl/ARLEditDialog'
import type { ARL, EMP } from '../../types/lf410'

const TABS = ['OVERRIDE', 'LF1xx', 'LF2xx', 'LF3xx'] as const

const COL_WIDTHS = ['110px', '52px', '70px', '1fr', '110px', '52px', '72px', '72px']
const COL_HEADS = ['Mã', 'Ưu tiên', 'Country', 'Keywords', 'PIC', 'SLA', 'Active', '']

export function ARLConfigPage() {
  const { user } = useAuthStore()
  const isManager = user?.role_legal === 'LEGAL_MANAGER' || user?.role_legal === 'Approver'

  const [rules, setRules] = useState<ARL[]>([])
  const [employees, setEmployees] = useState<EMP[]>([])
  const [activeTab, setActiveTab] = useState<string>('OVERRIDE')
  const [editingRule, setEditingRule] = useState<Partial<ARL> | null>(null)
  const [showDialog, setShowDialog] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)

  const loadRules = async () => {
    try {
      const data = await fetchARLRules()
      setRules(data)
    } catch { /* ignore */ }
  }

  useEffect(() => {
    if (isManager) {
      loadRules()
      fetchEmployees().then(setEmployees).catch(() => {})
    }
  }, [isManager])

  if (!isManager) {
    return (
      <div style={{
        padding: '64px 32px',
        textAlign: 'center',
        color: 'var(--text-3)',
        fontFamily: 'var(--font-body)',
        fontSize: 14,
      }}>
        Chỉ dành cho Manager
      </div>
    )
  }

  const filteredRules = rules
    .filter((r) => r.arl_group === activeTab)
    .sort((a, b) => a.priority_order - b.priority_order)

  const handleEdit = (rule: ARL) => { setEditingRule(rule); setShowDialog(true) }
  const handleAdd = () => { setEditingRule(null); setShowDialog(true) }

  const handleSave = async (data: Partial<ARL>) => {
    try {
      if (data.arl_id) {
        await updateARL(data.arl_id, data)
      } else {
        await createARL(data)
      }
      setShowDialog(false)
      loadRules()
    } catch { /* ignore */ }
  }

  const handleDelete = async (arlId: string) => {
    try {
      await deleteARL(arlId)
      setDeleteConfirm(null)
      loadRules()
    } catch { /* ignore */ }
  }

  const handleToggleActive = async (rule: ARL) => {
    try {
      await updateARL(rule.arl_id, { is_active: !rule.is_active })
      loadRules()
    } catch { /* ignore */ }
  }

  const renderKeywords = (kw: string | null) => {
    if (!kw) return <span style={{ color: 'var(--text-3)' }}>—</span>
    return (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
        {kw.split(',').map((k) => (
          <span key={k} style={{
            background: 'var(--accent-muted)',
            color: 'var(--accent)',
            fontSize: 10.5,
            fontFamily: 'var(--font-mono)',
            padding: '1px 6px',
            borderRadius: 3,
          }}>
            {k.trim()}
          </span>
        ))}
      </div>
    )
  }

  const gridTemplate = COL_WIDTHS.join(' ')

  return (
    <div data-testid="arl-config-page" style={{ padding: '28px 32px', minHeight: '100vh' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{
            fontFamily: 'var(--font-display)',
            fontSize: 22,
            fontWeight: 700,
            color: 'var(--text-0)',
            letterSpacing: '-0.02em',
            margin: 0,
          }}>
            Assignment Rules
          </h1>
          <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--text-3)', fontFamily: 'var(--font-body)' }}>
            {rules.length} rules — ARL matching engine
          </p>
        </div>
        <button
          data-testid="btn-add-rule"
          onClick={handleAdd}
          style={{
            padding: '8px 16px',
            borderRadius: 7,
            fontSize: 13,
            fontWeight: 500,
            fontFamily: 'var(--font-body)',
            background: 'var(--brand)',
            color: '#fff',
            border: 'none',
            cursor: 'pointer',
            transition: 'opacity 0.12s',
          }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.opacity = '0.88' }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.opacity = '1' }}
        >
          + Thêm rule
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 16 }}>
        {TABS.map((tab) => (
          <button
            key={tab}
            data-testid={`tab-${tab}`}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '6px 14px',
              borderRadius: 6,
              fontSize: 12,
              fontFamily: 'var(--font-mono)',
              fontWeight: 500,
              border: 'none',
              cursor: 'pointer',
              transition: 'background 0.1s, color 0.1s',
              background: activeTab === tab ? 'var(--brand)' : 'var(--s2)',
              color: activeTab === tab ? '#fff' : 'var(--text-2)',
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Table */}
      <div style={{
        background: 'var(--s0)',
        borderRadius: 10,
        border: '1px solid var(--border)',
        overflow: 'hidden',
      }}>
        {/* Header */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: gridTemplate,
          gap: 0,
          padding: '9px 16px',
          background: 'var(--s2)',
          borderBottom: '1px solid var(--border)',
        }}>
          {COL_HEADS.map((col) => (
            <div key={col} style={{
              fontSize: 10.5,
              fontFamily: 'var(--font-mono)',
              fontWeight: 600,
              color: 'var(--text-3)',
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
            }}>
              {col}
            </div>
          ))}
        </div>

        {/* Rows */}
        <div>
          {filteredRules.length === 0 && (
            <div style={{
              padding: '32px',
              textAlign: 'center',
              color: 'var(--text-3)',
              fontSize: 13,
              fontFamily: 'var(--font-body)',
            }}>
              Không có rule trong nhóm này
            </div>
          )}
          {filteredRules.map((rule, idx) => {
            const isLast = idx === filteredRules.length - 1
            return (
              <div
                key={rule.arl_id}
                data-testid={`arl-row-${rule.arl_id}`}
                style={{
                  display: 'grid',
                  gridTemplateColumns: gridTemplate,
                  gap: 0,
                  padding: '10px 16px',
                  borderBottom: isLast ? 'none' : '1px solid var(--border)',
                  alignItems: 'center',
                  transition: 'background 0.1s',
                }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'var(--brand-subtle)' }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'transparent' }}
              >
                <div
                  data-testid={`arl-code-${rule.arl_id}`}
                  style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-2)', letterSpacing: '0.02em' }}
                >
                  {rule.arl_code}
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-1)', fontWeight: 500 }}>
                  {rule.priority_order}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-2)', fontFamily: 'var(--font-mono)' }}>
                  {rule.country_scope || '—'}
                </div>
                <div>{renderKeywords(rule.keyword_match)}</div>
                <div style={{ fontSize: 12, color: 'var(--text-1)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {rule.default_pic_name || rule.default_pic_id}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-2)', fontFamily: 'var(--font-mono)' }}>
                  {rule.sla_hours}h
                </div>
                <div>
                  <button
                    data-testid={`toggle-active-${rule.arl_id}`}
                    onClick={() => handleToggleActive(rule)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                  >
                    <span
                      data-testid={`active-badge-${rule.arl_id}`}
                      style={{
                        fontSize: 10.5,
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 600,
                        padding: '2px 7px',
                        borderRadius: 4,
                        background: rule.is_active ? 'var(--ut3-bg)' : 'var(--s2)',
                        color: rule.is_active ? 'var(--ut3-text)' : 'var(--text-3)',
                      }}
                    >
                      {rule.is_active ? 'Active' : 'Off'}
                    </span>
                  </button>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    data-testid={`edit-${rule.arl_id}`}
                    onClick={() => handleEdit(rule)}
                    style={{
                      background: 'none', border: 'none', cursor: 'pointer',
                      fontSize: 12, color: 'var(--accent)', fontFamily: 'var(--font-body)',
                      padding: 0, textDecoration: 'underline',
                    }}
                  >
                    Sửa
                  </button>
                  <button
                    data-testid={`delete-${rule.arl_id}`}
                    onClick={() => setDeleteConfirm(rule.arl_id)}
                    style={{
                      background: 'none', border: 'none', cursor: 'pointer',
                      fontSize: 12, color: 'var(--ut1-text)', fontFamily: 'var(--font-body)',
                      padding: 0, textDecoration: 'underline',
                    }}
                  >
                    Xóa
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {showDialog && (
        <ARLEditDialog
          rule={editingRule}
          employees={employees}
          onSave={handleSave}
          onClose={() => setShowDialog(false)}
        />
      )}

      {deleteConfirm && (
        <div style={{
          position: 'fixed', inset: 0,
          background: 'oklch(0.10 0.010 89 / 0.30)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 50,
        }}>
          <div style={{
            background: 'var(--s0)',
            borderRadius: 10,
            boxShadow: '0 8px 32px oklch(0.10 0.010 89 / 0.14)',
            padding: '24px',
            width: 320,
            border: '1px solid var(--border)',
          }}>
            <p style={{ fontSize: 14, color: 'var(--text-1)', margin: '0 0 20px', fontFamily: 'var(--font-body)' }}>
              Xác nhận xóa rule này?
            </p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button
                onClick={() => setDeleteConfirm(null)}
                style={{
                  padding: '7px 14px',
                  borderRadius: 6,
                  border: '1px solid var(--border)',
                  background: 'var(--s0)',
                  color: 'var(--text-2)',
                  fontSize: 13,
                  fontFamily: 'var(--font-body)',
                  cursor: 'pointer',
                }}
              >
                Hủy
              </button>
              <button
                data-testid="btn-confirm-delete"
                onClick={() => handleDelete(deleteConfirm)}
                style={{
                  padding: '7px 14px',
                  borderRadius: 6,
                  border: 'none',
                  background: 'var(--ut1-text)',
                  color: '#fff',
                  fontSize: 13,
                  fontFamily: 'var(--font-body)',
                  cursor: 'pointer',
                }}
              >
                Xóa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
