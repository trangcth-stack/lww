import { useEffect, useState } from 'react'
import { useAuthStore } from '../../stores/auth.store'
import { fetchARLRules, createARL, updateARL, deleteARL, fetchEmployees } from '../../api/legalApi'
import { ARLEditDialog } from '../../components/legal/arl/ARLEditDialog'
import type { ARL, EMP } from '../../types/lf410'

const TABS = ['OVERRIDE', 'LF1xx', 'LF2xx', 'LF3xx'] as const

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
    return <div className="p-6 text-center text-gray-500">Chỉ dành cho Manager</div>
  }

  const filteredRules = rules
    .filter((r) => r.arl_group === activeTab)
    .sort((a, b) => a.priority_order - b.priority_order)

  const handleEdit = (rule: ARL) => {
    setEditingRule(rule)
    setShowDialog(true)
  }

  const handleAdd = () => {
    setEditingRule(null)
    setShowDialog(true)
  }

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
    if (!kw) return <span className="text-gray-400">—</span>
    return (
      <div className="flex flex-wrap gap-1">
        {kw.split(',').map((k) => (
          <span key={k} className="bg-blue-100 text-blue-800 text-xs px-1.5 py-0.5 rounded">{k.trim()}</span>
        ))}
      </div>
    )
  }

  return (
    <div data-testid="arl-config-page" className="p-6">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold">Assignment Rules</h1>
        <button data-testid="btn-add-rule" onClick={handleAdd} className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700">
          + Thêm rule
        </button>
      </div>

      <div className="flex gap-1 border-b mb-4">
        {TABS.map((tab) => (
          <button
            key={tab}
            data-testid={`tab-${tab}`}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm border-b-2 ${activeTab === tab ? 'border-blue-600 text-blue-600 font-medium' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
            {tab}
          </button>
        ))}
      </div>

      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-gray-600 text-left">
            <th className="py-2 px-2">Mã</th>
            <th className="py-2 px-2">Ưu tiên</th>
            <th className="py-2 px-2">Country</th>
            <th className="py-2 px-2">Keywords</th>
            <th className="py-2 px-2">PIC</th>
            <th className="py-2 px-2">SLA</th>
            <th className="py-2 px-2">Active</th>
            <th className="py-2 px-2"></th>
          </tr>
        </thead>
        <tbody>
          {filteredRules.map((rule) => (
            <tr key={rule.arl_id} data-testid={`arl-row-${rule.arl_id}`} className="border-b border-gray-100">
              <td className="py-2 px-2 font-mono text-xs" data-testid={`arl-code-${rule.arl_id}`}>{rule.arl_code}</td>
              <td className="py-2 px-2">{rule.priority_order}</td>
              <td className="py-2 px-2">{rule.country_scope || '—'}</td>
              <td className="py-2 px-2">{renderKeywords(rule.keyword_match)}</td>
              <td className="py-2 px-2">{rule.default_pic_name || rule.default_pic_id}</td>
              <td className="py-2 px-2">{rule.sla_hours}h</td>
              <td className="py-2 px-2">
                <button
                  data-testid={`toggle-active-${rule.arl_id}`}
                  onClick={() => handleToggleActive(rule)}
                >
                  <span
                    data-testid={`active-badge-${rule.arl_id}`}
                    className={`text-xs px-2 py-0.5 rounded ${rule.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500'}`}
                  >
                    {rule.is_active ? 'Active' : 'Inactive'}
                  </span>
                </button>
              </td>
              <td className="py-2 px-2 flex gap-1">
                <button data-testid={`edit-${rule.arl_id}`} onClick={() => handleEdit(rule)} className="text-blue-600 text-xs hover:underline">Sửa</button>
                <button data-testid={`delete-${rule.arl_id}`} onClick={() => setDeleteConfirm(rule.arl_id)} className="text-red-600 text-xs hover:underline">Xóa</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {showDialog && (
        <ARLEditDialog
          rule={editingRule}
          employees={employees}
          onSave={handleSave}
          onClose={() => setShowDialog(false)}
        />
      )}

      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 w-80">
            <p className="mb-4">Xác nhận xóa rule này?</p>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setDeleteConfirm(null)} className="px-4 py-2 text-sm border rounded">Hủy</button>
              <button data-testid="btn-confirm-delete" onClick={() => handleDelete(deleteConfirm)} className="px-4 py-2 text-sm bg-red-600 text-white rounded">Xóa</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
