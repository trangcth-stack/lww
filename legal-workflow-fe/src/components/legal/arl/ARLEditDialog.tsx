import { useState, useEffect } from 'react'
import { LegalType, ComplexityLevel } from '../../../types/lf410'
import type { ARL, EMP } from '../../../types/lf410'

interface ARLEditDialogProps {
  rule: Partial<ARL> | null
  employees: EMP[]
  onSave: (data: Partial<ARL>) => void
  onClose: () => void
}

const ARL_GROUPS = ['OVERRIDE', 'LF1xx', 'LF2xx', 'LF3xx']

export function ARLEditDialog({ rule, employees, onSave, onClose }: ARLEditDialogProps) {
  const [form, setForm] = useState<Partial<ARL>>({
    arl_code: '',
    arl_group: 'OVERRIDE',
    priority_order: 1,
    country_scope: null,
    keyword_match: null,
    legal_type_match: null,
    tst_id_match: null,
    complexity_scope: null,
    default_pic_id: '',
    default_backup_id: null,
    sla_hours: 48,
    sla_days_suffix: null,
    is_active: true,
    description: null,
    example_tasks: null,
    ...rule,
  })

  useEffect(() => {
    if (rule) {
      setForm((prev) => ({ ...prev, ...rule }))
    }
  }, [rule])

  const setField = (key: string, value: any) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
      <div data-testid="arl-edit-dialog" className="bg-white rounded-lg shadow-xl p-6 w-[480px] max-h-[80vh] overflow-y-auto">
        <h3 className="font-bold text-lg mb-4">{rule?.arl_id ? 'Sửa Rule' : 'Thêm Rule'}</h3>

        <div className="space-y-3">
          <div>
            <label className="text-sm text-gray-600">Mã rule</label>
            <input data-testid="field-arl_code" value={form.arl_code || ''} onChange={(e) => setField('arl_code', e.target.value)} className="w-full border rounded px-3 py-1.5 text-sm" aria-label="Mã rule" />
          </div>
          <div>
            <label className="text-sm text-gray-600">Nhóm</label>
            <select data-testid="field-arl_group" value={form.arl_group || ''} onChange={(e) => setField('arl_group', e.target.value)} className="w-full border rounded px-3 py-1.5 text-sm" aria-label="Nhóm ARL">
              {ARL_GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm text-gray-600">Thứ tự ưu tiên</label>
            <input data-testid="field-priority_order" type="number" value={form.priority_order ?? ''} onChange={(e) => setField('priority_order', Number(e.target.value))} className="w-full border rounded px-3 py-1.5 text-sm" aria-label="Thứ tự ưu tiên" />
          </div>
          <div>
            <label className="text-sm text-gray-600">Country</label>
            <input data-testid="field-country_scope" value={form.country_scope || ''} onChange={(e) => setField('country_scope', e.target.value || null)} className="w-full border rounded px-3 py-1.5 text-sm" placeholder="VN, US, SG, ANY..." aria-label="Country scope" />
          </div>
          <div>
            <label className="text-sm text-gray-600">Keyword match</label>
            <input data-testid="field-keyword_match" value={form.keyword_match || ''} onChange={(e) => setField('keyword_match', e.target.value || null)} className="w-full border rounded px-3 py-1.5 text-sm" placeholder="trademark,IP,patent..." aria-label="Keyword match" />
          </div>
          <div>
            <label className="text-sm text-gray-600">Legal type</label>
            <select data-testid="field-legal_type_match" value={form.legal_type_match || ''} onChange={(e) => setField('legal_type_match', e.target.value || null)} className="w-full border rounded px-3 py-1.5 text-sm" aria-label="Legal type match">
              <option value="">Tất cả (ANY)</option>
              <option value={LegalType.A_ASSET}>A - Tài sản</option>
              <option value={LegalType.E_ENTITY}>E - Pháp nhân</option>
              <option value={LegalType.L_LABOR}>L - Lao động</option>
            </select>
          </div>
          <div>
            <label className="text-sm text-gray-600">TST ID Match</label>
            <input data-testid="field-tst_id_match" value={form.tst_id_match || ''} onChange={(e) => setField('tst_id_match', e.target.value || null)} className="w-full border rounded px-3 py-1.5 text-sm" placeholder="LF411, LF412..." aria-label="TST ID match" />
          </div>
          <div>
            <label className="text-sm text-gray-600">Complexity Scope</label>
            <select data-testid="field-complexity_scope" value={form.complexity_scope || ''} onChange={(e) => setField('complexity_scope', e.target.value || null)} className="w-full border rounded px-3 py-1.5 text-sm" aria-label="Complexity scope">
              <option value="">Tất cả</option>
              <option value="L1,L2">L1, L2 (Chaotic, Complex)</option>
              <option value="L3,L4">L3, L4 (Complicated, Simple)</option>
            </select>
          </div>
          <div>
            <label className="text-sm text-gray-600">PIC mặc định</label>
            <select data-testid="field-default_pic_id" value={form.default_pic_id || ''} onChange={(e) => setField('default_pic_id', e.target.value)} className="w-full border rounded px-3 py-1.5 text-sm" aria-label="PIC mặc định">
              <option value="">Chọn PIC</option>
              {employees.map((emp) => <option key={emp.emp_id} value={emp.emp_id}>{emp.emp_name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm text-gray-600">Backup PIC</label>
            <select data-testid="field-default_backup_id" value={form.default_backup_id || ''} onChange={(e) => setField('default_backup_id', e.target.value || null)} className="w-full border rounded px-3 py-1.5 text-sm" aria-label="Backup PIC">
              <option value="">Không có</option>
              {employees.map((emp) => <option key={emp.emp_id} value={emp.emp_id}>{emp.emp_name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm text-gray-600">SLA (giờ)</label>
            <input data-testid="field-sla_hours" type="number" value={form.sla_hours ?? ''} onChange={(e) => setField('sla_hours', Number(e.target.value))} className="w-full border rounded px-3 py-1.5 text-sm" aria-label="SLA giờ" />
          </div>
          <div>
            <label className="text-sm text-gray-600">SLA suffix</label>
            <input data-testid="field-sla_days_suffix" value={form.sla_days_suffix || ''} onChange={(e) => setField('sla_days_suffix', e.target.value || null)} className="w-full border rounded px-3 py-1.5 text-sm" placeholder="business days, calendar days..." aria-label="SLA days suffix" />
          </div>
          <div className="flex items-center gap-2">
            <input data-testid="field-is_active" type="checkbox" checked={form.is_active ?? true} onChange={(e) => setField('is_active', e.target.checked)} aria-label="Active" />
            <label className="text-sm text-gray-600">Active</label>
          </div>
          <div>
            <label className="text-sm text-gray-600">Mô tả</label>
            <textarea data-testid="field-description" value={form.description || ''} onChange={(e) => setField('description', e.target.value || null)} className="w-full border rounded px-3 py-1.5 text-sm min-h-[60px]" aria-label="Mô tả" />
          </div>
          <div>
            <label className="text-sm text-gray-600">Ví dụ tasks</label>
            <textarea data-testid="field-example_tasks" value={form.example_tasks || ''} onChange={(e) => setField('example_tasks', e.target.value || null)} className="w-full border rounded px-3 py-1.5 text-sm min-h-[40px]" placeholder="Trademark filing VN, DMCA takedown..." aria-label="Ví dụ tasks" />
          </div>
        </div>

        <div className="flex gap-2 justify-end mt-4">
          <button onClick={onClose} className="px-4 py-2 text-sm border rounded hover:bg-gray-50" aria-label="Hủy">Hủy</button>
          <button data-testid="btn-save-rule" onClick={() => onSave(form)} className="px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700" aria-label="Lưu rule">Lưu</button>
        </div>
      </div>
    </div>
  )
}
