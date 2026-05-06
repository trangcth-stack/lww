import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useHeader } from '../components/layout/AppLayout'
import { checkTypeIcons } from '../config/ui'
import { generateDocument } from '../services/generation/engine'
import type { GenerationInput } from '../services/generation/engine'
import api from '../services/api'
import '../styles/design-system.css'

type CheckType = 'trademark' | 'copyright' | 'privacy_policy' | 'terms_of_use' | 'ads_policy' | 'policy_risk'
interface DataEntry { items: string; description: string; storedOnServer: boolean }
const newEntry = (): DataEntry => ({ items: '', description: '', storedOnServer: false })

const FOUNDATIONS = ['Google Play', 'Apple App Store', 'Both']
const CATEGORIES = ['Dating App', 'Health', 'Dating 18+', 'Other']

const CHECK_TYPES: { id: CheckType; label: string; desc: string; icon: string; available: boolean }[] = [
  { id: 'trademark', label: 'Trademark', desc: 'Check thông tin, khả năng đăng ký nhãn hiệu.', icon: 'TM', available: true },
  { id: 'copyright', label: 'Copyright', desc: 'Check vi phạm bản quyền nội dung, mã nguồn và hình ảnh.', icon: '©', available: true },
  { id: 'privacy_policy', label: 'Privacy Policy', desc: 'Generate privacy policy phù hợp với GDPR, Google Play và App Store.', icon: 'PP', available: true },
  { id: 'terms_of_use', label: 'Term of Service', desc: 'Generate mẫu sử dụng có ràng buộc điều kiện và pháp lý cho sản phẩm.', icon: 'TS', available: true },
  { id: 'ads_policy', label: 'Ads Policy', desc: 'Phân tích nội dung quảng cáo theo Google Ads và Meta policy.', icon: 'AP', available: false },
  { id: 'policy_risk', label: 'Policy Risk', desc: 'Đánh giá risk compliance và cảnh báo nguy cơ từ reject platform.', icon: 'PR', available: false },
]

/* ─── Styles ─── */
const input: React.CSSProperties = { border:'1px solid #E5E7EB', color:'#111827', borderRadius:10, outline:'none', transition:'border .15s', fontFamily:'Inter, sans-serif', fontSize:14 }
const iCls = 'w-full px-4 py-3 bg-white placeholder:text-gray-300'

function Label({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label style={{ display:'block', fontSize:13, fontWeight:600, color:'#374151', marginBottom:6, letterSpacing:'-0.01em' }}>
      {children}{required && <span style={{ color:'#EF4444', marginLeft:2 }}>*</span>}
    </label>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:20 }}>
      <div style={{ width:4, height:18, borderRadius:2, background:'linear-gradient(180deg,#F59E0B,#D97706)', flexShrink:0 }} />
      <h3 style={{ fontSize:14, fontWeight:700, color:'#111827', margin:0, letterSpacing:'-0.02em' }}>{children}</h3>
      <div style={{ flex:1, height:1, background:'#F3F4F6' }} />
    </div>
  )
}

function Stepper({ current }: { current: number }) {
  const steps = [{ n:1, l:'Thông tin' }, { n:2, l:'Chi tiết' }, { n:3, l:'Xác nhận' }]
  return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', marginBottom:32 }}>
      {steps.map((s, i) => (
        <div key={s.n} style={{ display:'flex', alignItems:'center' }}>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <div style={{ width:32, height:32, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:13, fontWeight:700, background: current > s.n ? '#F59E0B' : current === s.n ? '#111827' : '#F3F4F6', color: current >= s.n ? '#fff' : '#9CA3AF', boxShadow: current === s.n ? '0 0 0 4px rgba(245,158,11,0.15)' : 'none', transition:'all .2s' }}>
              {current > s.n ? <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5"/></svg> : s.n}
            </div>
            <span style={{ fontSize:14, fontWeight: current >= s.n ? 600 : 400, color: current >= s.n ? '#111827' : '#9CA3AF' }}>{s.l}</span>
          </div>
          {i < 2 && <div style={{ width:56, height:2, margin:'0 16px', borderRadius:1, background: current > s.n ? '#F59E0B' : '#E5E7EB' }} />}
        </div>
      ))}
    </div>
  )
}

/* ─── BasicInfoGrid (Copyright, Privacy, Terms shared) ─── */
function BasicInfoGrid({ projectId, projectName, storeName, foundation, emailSupport, categories, onChange }: {
  projectId: string; projectName: string; storeName: string; foundation: string[]; emailSupport: string; categories: string[]
  onChange: (f: string, v: string | string[]) => void
}) {
  const tog = (f: 'foundation' | 'categories', val: string) => { const cur = f === 'foundation' ? foundation : categories; onChange(f, cur.includes(val) ? cur.filter(v => v !== val) : [...cur, val]) }
  return (
    <>
      <div className="grid grid-cols-3 gap-5">
        <div><Label>Project ID</Label><input type="text" value={projectId} onChange={e => onChange('projectId', e.target.value)} placeholder="Ví dụ: APL.123" className={iCls} style={input} /></div>
        <div><Label>Project Name</Label><input type="text" value={projectName} onChange={e => onChange('projectName', e.target.value)} placeholder="Ví dụ: Caller ID" className={iCls} style={input} /></div>
        <div><Label>Store Name</Label><input type="text" value={storeName} onChange={e => onChange('storeName', e.target.value)} placeholder="Ví dụ: ABS" className={iCls} style={input} /></div>
      </div>
      <div className="grid grid-cols-3 gap-5 mt-7">
        <div><Label>Foundation</Label><div className="rounded-xl p-4 space-y-3.5" style={{ background: 'var(--color-surface-secondary)', border: '1px solid var(--color-border)', borderRadius: 10 }}>{FOUNDATIONS.map(f => <label key={f} className="flex items-center gap-3 text-[14px] cursor-pointer" style={{ color: '#1C2024' }}><input type="checkbox" checked={foundation.includes(f)} onChange={() => tog('foundation', f)} className="accent-[#5B5BD6] w-[18px] h-[18px]" />{f}</label>)}</div></div>
        <div><Label>Email Support</Label><input type="text" value={emailSupport} onChange={e => onChange('emailSupport', e.target.value)} placeholder="Ví dụ: ABS" className={iCls} style={input} /></div>
        <div><Label>Categories of app</Label><div className="rounded-xl p-4 space-y-3.5" style={{ background: 'var(--color-surface-secondary)', border: '1px solid var(--color-border)', borderRadius: 10 }}>{CATEGORIES.map(c => <label key={c} className="flex items-center gap-3 text-[14px] cursor-pointer" style={{ color: '#1C2024' }}><input type="checkbox" checked={categories.includes(c)} onChange={() => tog('categories', c)} className="accent-[#5B5BD6] w-[18px] h-[18px]" />{c}</label>)}</div></div>
      </div>
    </>
  )
}

/* ════════════════════════════════════════════════ */
export function CreateTaskPage() {
  const navigate = useNavigate()
  const { setHeader } = useHeader()
  const [step, setStep] = useState(1)
  const [title, setTitle] = useState('')
  const [checkType, setCheckType] = useState<CheckType | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Trademark (SOP LF221: App name, Short desc, Long desc, Icon, PP URL, TOS URL)
  const [tmAppNames, setTmAppNames] = useState([''])
  const [tmPlatform, setTmPlatform] = useState<'ios' | 'android'>('ios')
  const [tmKeywords, setTmKeywords] = useState([''])
  const [tmShortDesc, setTmShortDesc] = useState('')
  const [tmLongDesc, setTmLongDesc] = useState('')
  // Copyright (SOP LF211: UI/UX comparison file upload)
  const [cpAppName, setCpAppName] = useState('')
  const [cpFileName, setCpFileName] = useState('')
  const [cpNotes, setCpNotes] = useState('')
  // Privacy Policy (wireframe: 6-field grid + Permissions + Data Collection)
  const [ppProjectId, setPpProjectId] = useState(''); const [ppName, setPpName] = useState(''); const [ppStore, setPpStore] = useState('')
  const [ppFoundation, setPpFoundation] = useState<string[]>([]); const [ppEmail, setPpEmail] = useState(''); const [ppCategories, setPpCategories] = useState<string[]>([])
  const [ppPermissions, setPpPermissions] = useState<{ name: string; desc: string; isSensitive: boolean }[]>([{ name: '', desc: '', isSensitive: false }])
  const [ppUserProvided, setPpUserProvided] = useState<DataEntry[]>([newEntry()])
  const [ppAutoCollected, setPpAutoCollected] = useState<DataEntry[]>([newEntry()])
  const [ppThirdParty, setPpThirdParty] = useState<DataEntry[]>([newEntry()])
  const [ppNotes, setPpNotes] = useState('')
  // Terms (wireframe: 6-field grid + Subscriptions + Restrictions)
  const [tuProjectId, setTuProjectId] = useState(''); const [tuName, setTuName] = useState(''); const [tuStore, setTuStore] = useState('')
  const [tuFoundation, setTuFoundation] = useState<string[]>([]); const [tuEmail, setTuEmail] = useState(''); const [tuCategories, setTuCategories] = useState<string[]>([])
  const [tuHasSub, setTuHasSub] = useState<'yes' | 'no' | ''>('')
  const [tuPrice, setTuPrice] = useState(''); const [tuPay, setTuPay] = useState('')
  const [tuRefund, setTuRefund] = useState(''); const [tuRenew, setTuRenew] = useState(''); const [tuTrial, setTuTrial] = useState('')
  const [tuAge, setTuAge] = useState(''); const [tuGeo, setTuGeo] = useState(''); const [tuBanned, setTuBanned] = useState(''); const [tuUgc, setTuUgc] = useState('')
  const [tuNotes, setTuNotes] = useState('')

  const [productCode, setProductCode] = useState('')

  function generateTaskCode(checkType: string, productCode: string): string {
    const now = new Date()
    const dd = String(now.getDate()).padStart(2, '0')
    const mm = String(now.getMonth() + 1).padStart(2, '0')
    const yy = String(now.getFullYear()).slice(-2)
    const dateStr = `${dd}${mm}${yy}`

    const prefix = ({
      'trademark': 'TM',
      'trademark_check': 'TM',
      'copyright': 'CR',
      'privacy_policy': 'PP',
      'terms_of_service': 'TOS',
      'terms_of_use': 'TOS',
    } as Record<string, string>)[checkType] || 'OTHER'

    const code = (productCode || 'APP').trim().toUpperCase()
    return `${prefix}-${code}-${dateStr}`
  }

  useEffect(() => { setHeader('Tạo yêu cầu kiểm tra mới', 'Bắt đầu quy trình giám tuyến AI để bảo vệ tài sản trí tuệ của bạn.') }, [setHeader])

  const handleSubmit = async () => {
    setSubmitting(true); setError(null); setSuccess(null)
    try {
      // PP/TOS: use template-preserving generation engine then navigate to preview
      if (checkType === 'privacy_policy' || checkType === 'terms_of_use') {
        const genInput: GenerationInput = {
          storeName: ppStore || tuStore || 'Apero',
          appName: ppName || tuName || title,
          contactEmail: ppEmail || tuEmail || 'legal@apero.vn',
          platform: ppFoundation.includes('Both') || tuFoundation.includes('Both') ? 'both' : ppFoundation.includes('Apple App Store') ? 'apple_app_store' : 'google_play',
          appCategory: (() => {
            const cats = checkType === 'privacy_policy' ? ppCategories : tuCategories
            if (cats.includes('Health')) return 'health' as const
            if (cats.includes('Dating App')) return 'dating_ai' as const
            if (cats.includes('Dating 18+')) return 'dating_ai' as const
            return 'general' as const
          })(),
          permissions: (checkType === 'privacy_policy' ? ppPermissions : [])
            .filter(p => p.name.trim())
            .map(p => ({ name: p.name, purpose: p.desc || p.name })),
          userProvidedData: checkType === 'privacy_policy' ? ppUserProvided : [],
          autoCollectedData: checkType === 'privacy_policy' ? ppAutoCollected : [],
          thirdPartyData: checkType === 'privacy_policy' ? ppThirdParty : [],
          hasSubscription: tuHasSub === 'yes',
          subscriptionDetails: tuPrice ? `Giá: ${tuPrice}. Thanh toán: ${tuPay || 'in-app purchase'}.` : undefined,
          ageRestriction: tuAge || '13',
          additionalNotes: checkType === 'privacy_policy' ? ppNotes : tuNotes,
        }
        const docType = checkType === 'privacy_policy' ? 'privacy_policy' as const : 'terms_of_service' as const
        const generatedDoc = generateDocument(docType, genInput)
        // Also create the task in backend
        const productName = checkType === 'privacy_policy'
          ? (productCode || ppName)
          : (productCode || tuName)
        const generatedCode = generateTaskCode(checkType, productName || title || 'ORDER')
        const payload = {
          tst_id: 'TST-021',
          title: title.trim() || generatedCode,
          tsi_code_display: generatedCode,
          priority: 'MEDIUM',
          filters: [{ filter_type: 'APP_NAME', filter_code: genInput.appName }].filter(f => f.filter_code),
        }
        await api.post('/api/legal/task/', payload).catch(() => {}) // best-effort
        navigate('/legal/policy-preview', { state: { docs: generatedDoc ? [generatedDoc] : [] } })
        return
      }

      // Trademark / Copyright: submit to API
      let payload: Record<string, unknown>
      if (checkType === 'trademark') {
        const tmCode = generateTaskCode('trademark', productCode || tmAppNames[0] || 'ORDER')
        payload = { tst_id: 'TST-010', title: title.trim() || tmCode, tsi_code_display: tmCode, priority: 'MEDIUM', filters: [{ filter_type: 'APP_NAMES', filter_code: tmAppNames.filter(n => n.trim()).join(',') }, { filter_type: 'PLATFORM', filter_code: tmPlatform }, { filter_type: 'KEYWORDS', filter_code: tmKeywords.filter(k => k.trim()).join(',') }, { filter_type: 'SHORT_DESC', filter_code: tmShortDesc }, { filter_type: 'LONG_DESC', filter_code: tmLongDesc }].filter(f => f.filter_code) }
      } else {
        const crCode = generateTaskCode('copyright', productCode || cpAppName || title || 'ORDER')
        payload = { tst_id: 'TST-001', title: title.trim() || crCode, tsi_code_display: crCode, priority: 'MEDIUM', filters: [{ filter_type: 'APP_NAME', filter_code: cpAppName }, { filter_type: 'FILE_NAME', filter_code: cpFileName }, { filter_type: 'NOTES', filter_code: cpNotes }].filter(f => f.filter_code) }
      }
      try {
        const res = await api.post('/api/legal/task/', payload)
        const tsiId = res.data?.data?.tsi_id
        setSuccess(checkType === 'trademark'
          ? 'Tạo thành công! Đang khởi động AI kiểm tra nhãn hiệu...'
          : 'Tạo thành công!')

        if (tsiId) {
          if (checkType === 'trademark') {
            try {
              const { submitTrademarkCheck } = await import('../services/trademarkAgent')
              const agentInput = {
                appNames: tmAppNames.filter(n => n.trim()).map(n => ({ appName: n })),
                platform: tmPlatform,
                shortDescs: tmShortDesc.trim() ? [tmShortDesc] : undefined,
                longDescs: tmLongDesc.trim() ? [tmLongDesc] : undefined,
              }
              await submitTrademarkCheck(tsiId, agentInput)
              // Save tsiId to localStorage so TaskDetailPage can poll
              localStorage.setItem(`tm_job_${tsiId}`, JSON.stringify({
                jobId: tsiId,
                status: 'pending',
                createdAt: new Date().toISOString(),
                tsiId: tsiId
              }))
              alert(`Trademark check started for task: ${tsiId}`)
            } catch (agentErr: any) {
              alert(`Agent ERROR: ${agentErr?.message || JSON.stringify(agentErr)}`)
              console.warn('Agent submit failed:', agentErr)
            }
          }
          setTimeout(() => navigate('/legal/tasks/' + tsiId), 1200)
        } else {
          setTimeout(() => navigate('/legal'), 1200)
        }
      } catch {
        // Backend offline — save to localStorage as offline task and show success
        const offlineId = 'offline-' + Date.now()
        const offlineTask = { tsi_id: offlineId, tsi_code: offlineId, title: (payload.title as string) || 'Draft', type: checkType, status: 'PENDING', created_at: new Date().toISOString(), ...payload }
        try {
          const cached = localStorage.getItem('lww_dashboard_cache')
          if (cached) {
            const data = JSON.parse(cached)
            if (!data.recent_tasks) data.recent_tasks = []
            data.recent_tasks.unshift(offlineTask)
            data.summary = data.summary || { pending: 0, in_progress: 0, completed: 0, overdue: 0 }
            data.summary.pending = (data.summary.pending || 0) + 1
            localStorage.setItem('lww_dashboard_cache', JSON.stringify(data))
          } else {
            localStorage.setItem('lww_dashboard_cache', JSON.stringify({ summary: { pending: 1, in_progress: 0, completed: 0, overdue: 0 }, by_type: {}, recent_tasks: [offlineTask] }))
          }
        } catch {}
        setSuccess('Tạo thành công! (Offline — sẽ đồng bộ khi có kết nối)')
        setTimeout(() => navigate('/legal'), 1200)
      }
    } catch (err: any) { setError(err?.response?.data?.detail ? JSON.stringify(err.response.data.detail) : 'Tạo thất bại') }
    finally { setSubmitting(false) }
  }

  return (
    <div data-testid="create-task-page" style={{ maxWidth:860, margin:'0 auto', fontFamily:'Inter,sans-serif' }}>

      <nav style={{ display:'flex', alignItems:'center', gap:6, fontSize:13, marginBottom:20 }}>
        <Link to="/legal" style={{ color:'#F59E0B', textDecoration:'none', fontWeight:500 }}>Trang chủ</Link>
        <span style={{ color:'#D1D5DB' }}>/</span>
        <span style={{ color:'#6B7280' }}>Tạo yêu cầu mới</span>
      </nav>

      <Stepper current={step} />

      <div style={{ background:'#fff', borderRadius:16, border:'1px solid #F3F4F6', padding:'36px 44px', boxShadow:'0 1px 3px rgba(0,0,0,0.04), 0 8px 24px rgba(0,0,0,0.04)' }}>
        {error && <div style={{ marginBottom:20, padding:'12px 16px', borderRadius:10, background:'#FEF2F2', border:'1px solid #FECACA', color:'#DC2626', fontSize:14 }}>{error}</div>}
        {success && <div style={{ marginBottom:20, padding:'12px 16px', borderRadius:10, background:'#F0FDF4', border:'1px solid #BBF7D0', color:'#16A34A', fontSize:14 }}>{success}</div>}

        {/* ═══ STEP 1 ═══ */}
        {step === 1 && (
          <div>
            <div style={{ textAlign:'center', marginBottom:36 }}>
              <div style={{ display:'inline-flex', alignItems:'center', gap:8, padding:'6px 16px', borderRadius:20, background:'linear-gradient(135deg,#FEF3C7,#FDE68A)', marginBottom:16 }}>
                <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="#D97706" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z"/></svg>
                <span style={{ fontSize:12, fontWeight:600, color:'#B45309' }}>AI-powered legal check</span>
              </div>
              <h2 style={{ fontSize:24, fontWeight:800, color:'transparent', background:'linear-gradient(135deg,#111827 0%,#6B7280 100%)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent', backgroundClip:'text', margin:'0 0 8px', letterSpacing:'-0.03em' }}>Bắt đầu kiểm tra</h2>
              <p style={{ fontSize:14, color:'#9CA3AF', margin:0 }}>Nhập tiêu đề và chọn loại kiểm tra phù hợp</p>
            </div>

            <div style={{ marginBottom:28 }}>
              <Label required>Tiêu đề đơn kiểm tra</Label>
              <input type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="Ví dụ: Notica App — Trademark Q2 2026"
                className={iCls} style={{ ...input, paddingLeft:16, paddingRight:16, paddingTop:14, paddingBottom:14, fontSize:15, borderRadius:12 }}
                onFocus={e => (e.target.style.borderColor='#F59E0B')} onBlur={e => (e.target.style.borderColor='#E5E7EB')} />
              <p style={{ fontSize:12, color:'#9CA3AF', marginTop:6 }}>Tên rõ ràng giúp team Legal xử lý nhanh hơn</p>

              <div style={{marginTop:16}}>
                <label style={{fontSize:12,fontWeight:600,color:'#344563',display:'block',marginBottom:6}}>
                  Mã sản phẩm <span style={{color:'#FF5630'}}>*</span>
                </label>
                <input
                  type="text"
                  placeholder="VD: NOTICA, WEPU, AIP192..."
                  value={productCode}
                  onChange={e => setProductCode(e.target.value.toUpperCase())}
                  style={{width:'100%',padding:'9px 12px',borderRadius:8,border:'1px solid #DFE1E6',fontSize:14,color:'#172B4D',outline:'none'}}
                />
                <p style={{fontSize:11,color:'#97A0AF',margin:'4px 0 0'}}>
                  Mã nội bộ để phân biệt sản phẩm. Ví dụ: NOTICA, WEPU, AIP128
                </p>
              </div>
            </div>

            <Label required>Chọn loại kiểm tra</Label>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginTop:10 }}>
              {CHECK_TYPES.map(ct => {
                const isSelected = checkType === ct.id
                const iconColors: Record<string, {bg:string;stroke:string}> = {
                  TM:{bg:'#FEF3C7',stroke:'#D97706'}, '©':{bg:'#D1FAE5',stroke:'#059669'},
                  PP:{bg:'#DBEAFE',stroke:'#2563EB'}, TS:{bg:'#EDE9FE',stroke:'#7C3AED'},
                  AP:{bg:'#FEF3C7',stroke:'#D97706'}, PR:{bg:'#FEE2E2',stroke:'#DC2626'}
                }
                const ic = iconColors[ct.icon] || {bg:'#F3F4F6',stroke:'#6B7280'}
                return (
                  <button key={ct.id} type="button" disabled={!ct.available} onClick={() => ct.available && setCheckType(ct.id)}
                    style={{ position:'relative', textAlign:'left', padding:'18px 20px', borderRadius:14, border: isSelected ? '2px solid #F59E0B' : '1.5px solid #F3F4F6', background: isSelected ? '#FFFBEB' : '#FAFAFA', cursor: ct.available ? 'pointer' : 'not-allowed', opacity: ct.available ? 1 : 0.45, transition:'all .15s', boxShadow: isSelected ? '0 0 0 3px rgba(245,158,11,0.12)' : 'none' }}>
                    {!ct.available && <span style={{ position:'absolute', top:12, right:12, fontSize:10, fontWeight:700, padding:'2px 8px', borderRadius:10, background:'#F3F4F6', color:'#9CA3AF', letterSpacing:'0.05em', textTransform:'uppercase' as const }}>Sắp ra mắt</span>}
                    <div style={{ display:'flex', alignItems:'flex-start', gap:14 }}>
                      <div style={{ width:42, height:42, borderRadius:12, background:ic.bg, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                        <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke={ic.stroke} strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d={checkTypeIcons[ct.icon] || ''}/></svg>
                      </div>
                      <div style={{ flex:1, minWidth:0 }}>
                        <p style={{ fontSize:14, fontWeight:700, color:'#111827', margin:'0 0 4px' }}>{ct.label}</p>
                        <p style={{ fontSize:12, color:'#6B7280', margin:0, lineHeight:1.5 }}>{ct.desc}</p>
                      </div>
                      {ct.available && (
                        <div style={{ width:20, height:20, borderRadius:'50%', border: isSelected ? 'none' : '2px solid #D1D5DB', background: isSelected ? '#F59E0B' : 'transparent', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, marginTop:2 }}>
                          {isSelected && <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5"/></svg>}
                        </div>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* ═══ STEP 2: TRADEMARK ═══ */}
        {step === 2 && checkType === 'trademark' && (
          <div>
            <div style={{ marginBottom:28 }}>
              <h2 style={{ fontSize:20, fontWeight:800, color:'#111827', margin:'0 0 4px', letterSpacing:'-0.03em' }}>Chi tiết Trademark</h2>
              <p style={{ fontSize:13, color:'#9CA3AF', margin:0 }}>Điền thông tin để AI kiểm tra khả năng đăng ký nhãn hiệu</p>
            </div>

            <SectionTitle>Thông tin ứng dụng</SectionTitle>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 240px', gap:28, marginBottom:32 }}>
              <div>
                <Label required>App Name</Label>
                <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                  {tmAppNames.map((name, i) => (
                    <div key={i} style={{ position:'relative' }}>
                      <input type="text" value={name} maxLength={30}
                        onChange={e => { const n=[...tmAppNames]; n[i]=e.target.value; setTmAppNames(n) }}
                        placeholder={i===0?'AI Language Tutor':'Talksy AI: Speak English'}
                        className={iCls} style={{ ...input, paddingRight:72, borderRadius:10 }}
                        onFocus={e=>(e.target.style.borderColor='#F59E0B')} onBlur={e=>(e.target.style.borderColor='#E5E7EB')} />
                      <div style={{ position:'absolute', right:10, top:'50%', transform:'translateY(-50%)', display:'flex', alignItems:'center', gap:6 }}>
                        <span style={{ fontSize:11, color:'#D1D5DB' }}>{name.length}/30</span>
                        {tmAppNames.length>1 && <button type="button" onClick={()=>setTmAppNames(tmAppNames.filter((_,j)=>j!==i))} style={{ width:18, height:18, borderRadius:4, background:'#FEE2E2', border:'none', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}><svg width="10" height="10" fill="none" viewBox="0 0 24 24" stroke="#DC2626" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg></button>}
                      </div>
                    </div>
                  ))}
                </div>
                <button type="button" onClick={()=>setTmAppNames([...tmAppNames,''])} style={{ display:'inline-flex', alignItems:'center', gap:5, marginTop:10, fontSize:13, fontWeight:600, color:'#F59E0B', background:'none', border:'none', cursor:'pointer', padding:0 }}>
                  <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15"/></svg>Thêm tên
                </button>
                <div style={{ marginTop:24 }}>
                  <Label>Platform</Label>
                  <div style={{ display:'flex', gap:10 }}>
                    {(['ios','android'] as const).map(p => (
                      <label key={p} onClick={()=>setTmPlatform(p)} style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', gap:8, padding:'10px', borderRadius:10, border: tmPlatform===p ? '2px solid #F59E0B' : '1.5px solid #E5E7EB', background: tmPlatform===p ? '#FFFBEB' : '#FAFAFA', cursor:'pointer', fontSize:14, fontWeight: tmPlatform===p ? 600 : 400, color: tmPlatform===p ? '#B45309' : '#6B7280', transition:'all .15s' }}>
                        <input type="radio" name="tm-platform" checked={tmPlatform===p} onChange={()=>setTmPlatform(p)} style={{ display:'none' }}/>
                        {p==='ios' ? <svg width="16" height="16" viewBox="0 0 24 24" fill={tmPlatform===p?'#B45309':'#9CA3AF'}><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/></svg> : <svg width="16" height="16" viewBox="0 0 24 24" fill={tmPlatform===p?'#B45309':'#9CA3AF'}><path d="M6 18c0 .55.45 1 1 1h1v3.5c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5V19h2v3.5c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5V19h1c.55 0 1-.45 1-1V8H6v10zM3.5 8C2.67 8 2 8.67 2 9.5v7c0 .83.67 1.5 1.5 1.5S5 17.33 5 16.5v-7C5 8.67 4.33 8 3.5 8zm17 0c-.83 0-1.5.67-1.5 1.5v7c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5v-7c0-.83-.67-1.5-1.5-1.5zm-4.97-5.84l1.3-1.3c.2-.2.2-.51 0-.71-.2-.2-.51-.2-.71 0l-1.48 1.48C13.85 1.23 12.95 1 12 1c-.96 0-1.86.23-2.66.63L7.85.15c-.2-.2-.51-.2-.71 0-.2.2-.2.51 0 .71l1.31 1.31A5.983 5.983 0 006 7h12c0-1.99-.97-3.75-2.47-4.84zM10 5H9V4h1v1zm5 0h-1V4h1v1z"/></svg>}
                        {p==='ios'?'iOS':'Android'}
                      </label>
                    ))}
                  </div>
                </div>
              </div>
              <div>
                <Label>App Icon</Label>
                <div style={{ height:220, border:'2px dashed #E5E7EB', borderRadius:14, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', cursor:'pointer', background:'#FAFAFA', transition:'all .15s', gap:8 }}
                  onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.borderColor='#F59E0B';(e.currentTarget as HTMLElement).style.background='#FFFBEB'}}
                  onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.borderColor='#E5E7EB';(e.currentTarget as HTMLElement).style.background='#FAFAFA'}}>
                  <div style={{ width:48, height:48, borderRadius:12, background:'#FEF3C7', display:'flex', alignItems:'center', justifyContent:'center' }}>
                    <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="#D97706" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"/></svg>
                  </div>
                  <p style={{ fontSize:13, fontWeight:600, color:'#D97706', margin:0 }}>Tải icon lên</p>
                  <p style={{ fontSize:11, color:'#9CA3AF', margin:0 }}>PNG, SVG · 512×512px</p>
                </div>
              </div>
            </div>

            <SectionTitle>Nội dung kiểm tra</SectionTitle>
            <div style={{ marginBottom:24 }}>
              <Label>Keywords</Label>
              <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                {tmKeywords.map((kw,i) => (
                  <div key={i} style={{ position:'relative' }}>
                    <input type="text" value={kw} onChange={e=>{const k=[...tmKeywords];k[i]=e.target.value;setTmKeywords(k)}} placeholder="Nhập keyword..." className={iCls} style={{ ...input, borderRadius:10, paddingRight: tmKeywords.length>1?44:16 }}
                      onFocus={e=>(e.target.style.borderColor='#F59E0B')} onBlur={e=>(e.target.style.borderColor='#E5E7EB')} />
                    {tmKeywords.length>1 && <button type="button" onClick={()=>setTmKeywords(tmKeywords.filter((_,j)=>j!==i))} style={{ position:'absolute', right:10, top:'50%', transform:'translateY(-50%)', width:20, height:20, borderRadius:4, background:'#FEE2E2', border:'none', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}><svg width="10" height="10" fill="none" viewBox="0 0 24 24" stroke="#DC2626" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg></button>}
                  </div>
                ))}
              </div>
              <button type="button" onClick={()=>setTmKeywords([...tmKeywords,''])} style={{ display:'inline-flex', alignItems:'center', gap:5, marginTop:10, fontSize:13, fontWeight:600, color:'#F59E0B', background:'none', border:'none', cursor:'pointer', padding:0 }}>
                <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15"/></svg>Thêm keyword
              </button>
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>
              <div>
                <Label>Short Description</Label>
                <p style={{ fontSize:11, color:'#9CA3AF', marginBottom:8 }}>80 ký tự (Android) / 50 ký tự (iOS)</p>
                <textarea value={tmShortDesc} onChange={e=>setTmShortDesc(e.target.value)} rows={4} placeholder="Mô tả ngắn..." maxLength={tmPlatform==='ios'?50:80} className="resize-none" style={{ ...input, width:'100%', padding:'12px 14px', borderRadius:10, fontFamily:'Inter,sans-serif', fontSize:14 }} onFocus={e=>(e.target.style.borderColor='#F59E0B')} onBlur={e=>(e.target.style.borderColor='#E5E7EB')} />
                <p style={{ fontSize:11, color:'#D1D5DB', marginTop:4, textAlign:'right' }}>{tmShortDesc.length}/{tmPlatform==='ios'?50:80}</p>
              </div>
              <div>
                <Label>Long Description</Label>
                <p style={{ fontSize:11, color:'#9CA3AF', marginBottom:8 }}>Tối đa 4000 ký tự</p>
                <textarea value={tmLongDesc} onChange={e=>setTmLongDesc(e.target.value)} rows={4} placeholder="Mô tả chi tiết..." maxLength={4000} className="resize-none" style={{ ...input, width:'100%', padding:'12px 14px', borderRadius:10, fontFamily:'Inter,sans-serif', fontSize:14 }} onFocus={e=>(e.target.style.borderColor='#F59E0B')} onBlur={e=>(e.target.style.borderColor='#E5E7EB')} />
                <p style={{ fontSize:11, color:'#D1D5DB', marginTop:4, textAlign:'right' }}>{tmLongDesc.length}/4000</p>
              </div>
            </div>

            <div style={{ marginTop:32 }}>
              <SectionTitle>Tài liệu hình ảnh</SectionTitle>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
                {[{l:'Screenshot',ph:'PNG, JPG · Nhiều file',icon:'M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.41a2.25 2.25 0 013.182 0l2.909 2.91m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z'},
                  {l:'Feature Graphic',ph:'1024×500px · PNG, JPG',icon:'M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3m0 0l.5 1.5m-.5-1.5h-9.5m0 0l-.5 1.5'}
                ].map(item => (
                  <div key={item.l}>
                    <Label>{item.l}</Label>
                    <div style={{ height:130, border:'2px dashed #E5E7EB', borderRadius:12, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', cursor:'pointer', background:'#FAFAFA', gap:6, transition:'all .15s' }}
                      onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.borderColor='#F59E0B';(e.currentTarget as HTMLElement).style.background='#FFFBEB'}}
                      onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.borderColor='#E5E7EB';(e.currentTarget as HTMLElement).style.background='#FAFAFA'}}>
                      <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="#D1D5DB" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d={item.icon}/></svg>
                      <p style={{ fontSize:12, fontWeight:600, color:'#D97706', margin:0 }}>Tải {item.l.toLowerCase()}</p>
                      <p style={{ fontSize:11, color:'#9CA3AF', margin:0 }}>{item.ph}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ═══ STEP 2: COPYRIGHT ═══ */}
        {step === 2 && checkType === 'copyright' && (
          <div>
            <div style={{ marginBottom:28 }}>
              <h2 style={{ fontSize:20, fontWeight:800, color:'#111827', margin:'0 0 4px', letterSpacing:'-0.03em' }}>Chi tiết Copyright Check</h2>
              <p style={{ fontSize:13, color:'#9CA3AF', margin:0 }}>Upload bản so sánh UI/UX để Legal team kiểm tra bản quyền</p>
            </div>
            <SectionTitle>Thông tin yêu cầu</SectionTitle>
            <div style={{ marginBottom:28 }}>
              <Label required>Tên app cần kiểm tra</Label>
              <input type="text" value={cpAppName} onChange={e=>setCpAppName(e.target.value)} placeholder="Ví dụ: PhotoEditor Pro" className={iCls} style={{ ...input, borderRadius:10 }} onFocus={e=>(e.target.style.borderColor='#F59E0B')} onBlur={e=>(e.target.style.borderColor='#E5E7EB')} />
            </div>
            <SectionTitle>Tài liệu so sánh UI/UX</SectionTitle>
            <div style={{ border:'2px dashed #E5E7EB', borderRadius:16, padding:'36px 24px', display:'flex', flexDirection:'column', alignItems:'center', cursor:'pointer', background:'#FAFAFA', marginBottom:14, transition:'all .15s', gap:10 }}
              onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.borderColor='#F59E0B';(e.currentTarget as HTMLElement).style.background='#FFFBEB'}}
              onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.borderColor='#E5E7EB';(e.currentTarget as HTMLElement).style.background='#FAFAFA'}}>
              <div style={{ width:56, height:56, borderRadius:14, background:'#FEF3C7', display:'flex', alignItems:'center', justifyContent:'center' }}>
                <svg width="26" height="26" fill="none" viewBox="0 0 24 24" stroke="#D97706" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m6.75 12l-3-3m0 0l-3 3m3-3v6m-1.5-15H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"/></svg>
              </div>
              <p style={{ fontSize:15, fontWeight:700, color:'#D97706', margin:0 }}>Nhấn để tải lên hoặc kéo thả</p>
              <p style={{ fontSize:13, color:'#9CA3AF', margin:0 }}>PDF, DOCX, XLSX, PPTX, PNG, JPG</p>
              {cpFileName && <div style={{ display:'inline-flex', alignItems:'center', gap:6, padding:'6px 14px', borderRadius:8, background:'#F0FDF4', border:'1px solid #BBF7D0', fontSize:13, fontWeight:600, color:'#16A34A', marginTop:4 }}><svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>{cpFileName}</div>}
            </div>
            <input type="file" className="hidden" id="cp-file-input" accept=".pdf,.docx,.xlsx,.pptx,.png,.jpg,.jpeg" onChange={e=>{const f=e.target.files?.[0];if(f)setCpFileName(f.name)}} />
            <label htmlFor="cp-file-input" style={{ display:'inline-flex', alignItems:'center', gap:6, padding:'8px 16px', borderRadius:8, background:'#FEF3C7', border:'1px solid #FDE68A', fontSize:13, fontWeight:600, color:'#B45309', cursor:'pointer', marginBottom:28 }}>
              <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"/></svg>
              Chọn file từ máy tính
            </label>
            <SectionTitle>Yêu cầu file (SOP LF211)</SectionTitle>
            <div style={{ borderRadius:12, padding:'18px 20px', background:'#FFFBEB', border:'1px solid #FDE68A', display:'flex', flexDirection:'column', gap:12 }}>
              {['File so sánh bao gồm ≥3 app tham chiếu (app ý tưởng + app top thị trường)','Mỗi màn hình có screenshot rõ ràng, đúng version mới nhất','Ghi rõ nguồn: tên app, link store, version','Format đúng mẫu LF211-Copyright','Không file trống hoặc thiếu thông tin bắt buộc'].map((rule,i) => (
                <div key={i} style={{ display:'flex', alignItems:'flex-start', gap:10 }}>
                  <div style={{ width:20, height:20, borderRadius:6, background:'#FEF3C7', border:'1px solid #FDE68A', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, marginTop:1 }}>
                    <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="#D97706" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5"/></svg>
                  </div>
                  <p style={{ fontSize:13, color:'#92400E', margin:0, lineHeight:1.6 }}>{rule}</p>
                </div>
              ))}
            </div>
            <div style={{ marginTop:24 }}>
              <Label>Ghi chú thêm</Label>
              <textarea value={cpNotes} onChange={e=>setCpNotes(e.target.value)} rows={3} placeholder="Thông tin bổ sung cho Legal team..." className="resize-none" style={{ ...input, width:'100%', padding:'12px 14px', borderRadius:10, fontFamily:'Inter,sans-serif', fontSize:14 }} onFocus={e=>(e.target.style.borderColor='#F59E0B')} onBlur={e=>(e.target.style.borderColor='#E5E7EB')} />
            </div>
          </div>
        )}

        {/* ═══ STEP 2: PRIVACY POLICY ═══ */}
        {step === 2 && checkType === 'privacy_policy' && (
          <div>
            <div style={{ marginBottom:28 }}>
              <h2 style={{ fontSize:20, fontWeight:800, color:'#111827', margin:'0 0 4px', letterSpacing:'-0.03em' }}>Chi tiết Privacy Policy</h2>
              <p style={{ fontSize:13, color:'#9CA3AF', margin:0 }}>AI sẽ generate policy chuẩn GDPR, Google Play và App Store</p>
            </div>
            <BasicInfoGrid projectId={ppProjectId} projectName={ppName} storeName={ppStore} foundation={ppFoundation} emailSupport={ppEmail} categories={ppCategories}
              onChange={(f,v)=>{const m: Record<string,Function>={projectId:setPpProjectId,projectName:setPpName,storeName:setPpStore,foundation:setPpFoundation,emailSupport:setPpEmail,categories:setPpCategories};m[f]?.(v)}} />
            <div style={{ marginTop:32 }}>
              <SectionTitle>Permissions</SectionTitle>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 90px', gap:16, fontSize:12, fontWeight:600, color:'#9CA3AF', padding:'0 4px', marginBottom:10 }}><span>Permission</span><span>Mô tả</span><span style={{ textAlign:'center' }}>Sensitive?</span></div>
              <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                {ppPermissions.map((perm,i) => (
                  <div key={i} style={{ display:'grid', gridTemplateColumns:'1fr 1fr 90px', gap:16, alignItems:'center' }}>
                    <input type="text" value={perm.name} onChange={e=>{const p=[...ppPermissions];p[i]={...p[i],name:e.target.value};setPpPermissions(p)}} placeholder="android.permission..." className={iCls} style={{ ...input, borderRadius:8 }} onFocus={e=>(e.target.style.borderColor='#F59E0B')} onBlur={e=>(e.target.style.borderColor='#E5E7EB')} />
                    <input type="text" value={perm.desc} onChange={e=>{const p=[...ppPermissions];p[i]={...p[i],desc:e.target.value};setPpPermissions(p)}} placeholder="Mô tả quyền..." className={iCls} style={{ ...input, borderRadius:8 }} onFocus={e=>(e.target.style.borderColor='#F59E0B')} onBlur={e=>(e.target.style.borderColor='#E5E7EB')} />
                    <div style={{ display:'flex', justifyContent:'center' }}><input type="checkbox" checked={perm.isSensitive} onChange={e=>{const p=[...ppPermissions];p[i]={...p[i],isSensitive:e.target.checked};setPpPermissions(p)}} className="accent-[#F59E0B] w-5 h-5" /></div>
                  </div>
                ))}
              </div>
              <button type="button" onClick={()=>setPpPermissions([...ppPermissions,{name:'',desc:'',isSensitive:false}])} style={{ fontSize:13, fontWeight:600, color:'#F59E0B', background:'none', border:'none', cursor:'pointer', marginTop:12, padding:0 }}>+ Thêm permission</button>
            </div>
            <div style={{ marginTop:32 }}>
              <SectionTitle>Data Collection</SectionTitle>
              {([{label:'User provide',data:ppUserProvided,set:setPpUserProvided,ph:'Email, phone number...'},{label:'Collected Automatically',data:ppAutoCollected,set:setPpAutoCollected,ph:'App launches, crashes...'},{label:'Obtained from third party',data:ppThirdParty,set:setPpThirdParty,ph:'Email, phone number...'}]).map(({label,data,set,ph})=>(
                <div key={label} style={{ marginBottom:28 }}>
                  <p style={{ fontSize:14, fontWeight:700, color:'#111827', marginBottom:12 }}>{label}</p>
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 70px', gap:16, fontSize:12, fontWeight:600, color:'#9CA3AF', padding:'0 4px', marginBottom:8 }}><span>Data items</span><span>Description</span><span style={{ textAlign:'center' }}>Server?</span></div>
                  <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                    {data.map((entry,i)=>(
                      <div key={i} style={{ display:'grid', gridTemplateColumns:'1fr 1fr 70px', gap:16, alignItems:'center' }}>
                        <input type="text" value={entry.items} onChange={e=>{const d=[...data];d[i]={...d[i],items:e.target.value};set(d)}} placeholder={ph} className={iCls} style={{ ...input, borderRadius:8 }} onFocus={e=>(e.target.style.borderColor='#F59E0B')} onBlur={e=>(e.target.style.borderColor='#E5E7EB')} />
                        <input type="text" value={entry.description} onChange={e=>{const d=[...data];d[i]={...d[i],description:e.target.value};set(d)}} placeholder="Description" className={iCls} style={{ ...input, borderRadius:8 }} onFocus={e=>(e.target.style.borderColor='#F59E0B')} onBlur={e=>(e.target.style.borderColor='#E5E7EB')} />
                        <div style={{ display:'flex', justifyContent:'center' }}><input type="checkbox" checked={entry.storedOnServer} onChange={e=>{const d=[...data];d[i]={...d[i],storedOnServer:e.target.checked};set(d)}} className="accent-[#F59E0B] w-5 h-5" /></div>
                      </div>
                    ))}
                  </div>
                  <button type="button" onClick={()=>set([...data,newEntry()])} style={{ fontSize:13, fontWeight:600, color:'#F59E0B', background:'none', border:'none', cursor:'pointer', marginTop:10, padding:0 }}>+ Thêm dòng</button>
                </div>
              ))}
            </div>
            <div style={{ marginTop:28 }}>
              <SectionTitle>Yêu cầu đặc biệt</SectionTitle>
              <textarea value={ppNotes} onChange={e=>setPpNotes(e.target.value)} rows={3} placeholder="App sử dụng camera, cần khai báo rõ mục đích..." className="resize-none" style={{ ...input, width:'100%', padding:'12px 14px', borderRadius:10, fontFamily:'Inter,sans-serif', fontSize:14 }} onFocus={e=>(e.target.style.borderColor='#F59E0B')} onBlur={e=>(e.target.style.borderColor='#E5E7EB')} />
              {ppNotes.trim() && <div style={{ display:'flex', alignItems:'center', gap:6, marginTop:8 }}><svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="#7C3AED" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z"/></svg><p style={{ fontSize:12, fontWeight:600, color:'#7C3AED', margin:0 }}>AI sẽ bổ sung điều khoản — Cần Legal review</p></div>}
            </div>
          </div>
        )}

        {/* ═══ STEP 2: TERMS OF USE ═══ */}
        {step === 2 && checkType === 'terms_of_use' && (
          <div>
            <div style={{ marginBottom:28 }}>
              <h2 style={{ fontSize:20, fontWeight:800, color:'#111827', margin:'0 0 4px', letterSpacing:'-0.03em' }}>Chi tiết Term of Use</h2>
              <p style={{ fontSize:13, color:'#9CA3AF', margin:0 }}>AI generate điều khoản sử dụng có ràng buộc pháp lý cho sản phẩm</p>
            </div>
            <BasicInfoGrid projectId={tuProjectId} projectName={tuName} storeName={tuStore} foundation={tuFoundation} emailSupport={tuEmail} categories={tuCategories}
              onChange={(f,v)=>{const m: Record<string,Function>={projectId:setTuProjectId,projectName:setTuName,storeName:setTuStore,foundation:setTuFoundation,emailSupport:setTuEmail,categories:setTuCategories};m[f]?.(v)}} />
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:32, marginTop:32 }}>
              <div>
                <SectionTitle>Subscriptions & Payments</SectionTitle>
                <Label required>Có gói subscription?</Label>
                <div style={{ display:'flex', gap:10, marginBottom:24 }}>
                  {(['yes','no'] as const).map(v=>(
                    <button key={v} type="button" onClick={()=>setTuHasSub(v)} style={{ flex:1, padding:'11px', borderRadius:10, border: tuHasSub===v ? '2px solid #F59E0B' : '1.5px solid #E5E7EB', background: tuHasSub===v ? '#FFFBEB' : '#FAFAFA', fontSize:14, fontWeight: tuHasSub===v ? 700 : 400, color: tuHasSub===v ? '#B45309' : '#6B7280', cursor:'pointer', transition:'all .15s' }}>
                      {v==='yes'?'Có':'Không'}
                    </button>
                  ))}
                </div>
                {tuHasSub==='yes' && (
                  <div style={{ display:'flex', flexDirection:'column', gap:18 }}>
                    {[{val:tuPrice,set:setTuPrice,l:'Giá',p:'VD: 99.000đ/tháng'},{val:tuPay,set:setTuPay,l:'Phương thức thanh toán',p:'In-app / Stripe / VNPAY'},{val:tuRefund,set:setTuRefund,l:'Chính sách hoàn tiền',p:'Bao nhiêu ngày?'},{val:tuRenew,set:setTuRenew,l:'Tự động gia hạn',p:'Có/Không + điều kiện huỷ'},{val:tuTrial,set:setTuTrial,l:'Free trial',p:'Có/Không — bao nhiêu ngày?'}].map(f=>(
                      <div key={f.l}><Label>{f.l}</Label><input type="text" value={f.val} onChange={e=>f.set(e.target.value)} placeholder={f.p} className={iCls} style={{ ...input, borderRadius:10 }} onFocus={e=>(e.target.style.borderColor='#F59E0B')} onBlur={e=>(e.target.style.borderColor='#E5E7EB')} /></div>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <SectionTitle>User Restrictions</SectionTitle>
                <div style={{ display:'flex', flexDirection:'column', gap:18 }}>
                  {[{val:tuAge,set:setTuAge,l:'Giới hạn độ tuổi',p:'13+, 18+...'},{val:tuGeo,set:setTuGeo,l:'Giới hạn khu vực',p:'Quốc gia bị giới hạn'},{val:tuBanned,set:setTuBanned,l:'Hành vi bị cấm',p:'Spam, hack, nội dung vi phạm'},{val:tuUgc,set:setTuUgc,l:'Quyền sở hữu UGC',p:'Ai sở hữu nội dung user tạo?'}].map(f=>(
                    <div key={f.l}><Label>{f.l}</Label><input type="text" value={f.val} onChange={e=>f.set(e.target.value)} placeholder={f.p} className={iCls} style={{ ...input, borderRadius:10 }} onFocus={e=>(e.target.style.borderColor='#F59E0B')} onBlur={e=>(e.target.style.borderColor='#E5E7EB')} /></div>
                  ))}
                </div>
              </div>
            </div>
            <div style={{ marginTop:28 }}>
              <SectionTitle>Yêu cầu đặc biệt</SectionTitle>
              <textarea value={tuNotes} onChange={e=>setTuNotes(e.target.value)} rows={3} placeholder="App có AI chat, cần điều khoản AI disclaimer..." className="resize-none" style={{ ...input, width:'100%', padding:'12px 14px', borderRadius:10, fontFamily:'Inter,sans-serif', fontSize:14 }} onFocus={e=>(e.target.style.borderColor='#F59E0B')} onBlur={e=>(e.target.style.borderColor='#E5E7EB')} />
              {tuNotes.trim() && <div style={{ display:'flex', alignItems:'center', gap:6, marginTop:8 }}><svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="#7C3AED" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z"/></svg><p style={{ fontSize:12, fontWeight:600, color:'#7C3AED', margin:0 }}>AI sẽ bổ sung điều khoản — Cần Legal review</p></div>}
            </div>
          </div>
        )}

        {/* ═══ STEP 3: XÁC NHẬN ═══ */}
        {step === 3 && (
          <div style={{ textAlign:'center', padding:'24px 0' }}>
            <div style={{ width:72, height:72, borderRadius:20, background:'linear-gradient(135deg,#FEF3C7,#FDE68A)', margin:'0 auto 20px', display:'flex', alignItems:'center', justifyContent:'center' }}>
              <svg width="36" height="36" fill="none" viewBox="0 0 24 24" stroke="#D97706" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            </div>
            <h2 style={{ fontSize:22, fontWeight:800, color:'transparent', background:'linear-gradient(135deg,#111827,#6B7280)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent', backgroundClip:'text', margin:'0 0 8px', letterSpacing:'-0.03em' }}>Xác nhận tạo yêu cầu</h2>
            <p style={{ fontSize:14, color:'#9CA3AF', marginBottom:28 }}>Kiểm tra lại thông tin trước khi gửi cho Legal team</p>
            <div style={{ borderRadius:14, padding:'24px 28px', background:'#FAFAFA', border:'1px solid #F3F4F6', maxWidth:480, margin:'0 auto', display:'flex', flexDirection:'column', gap:16 }}>
              {[['Tiêu đề',title],['Loại kiểm tra',checkType]].map(([k,v])=>(
                <div key={k as string} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', fontSize:14 }}>
                  <span style={{ color:'#9CA3AF', fontWeight:500 }}>{k}</span>
                  <span style={{ fontWeight:700, color:'#111827' }}>{v || '-'}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginTop:20, paddingBottom:24 }}>
        <button type="button" onClick={()=>step===1?navigate('/legal'):setStep(s=>s-1)} style={{ fontSize:14, fontWeight:500, color:'#6B7280', background:'none', border:'none', cursor:'pointer', padding:0 }}>
          {step===1?'Huỷ':'← Quay lại'}
        </button>
        <span style={{ fontSize:13, color:'#D1D5DB', fontWeight:500 }}>Bước {step} / 3</span>
        {step < 3 ? (
          <button type="button" disabled={step===1?!(title.trim()&&productCode.trim()&&checkType):false} onClick={()=>setStep(s=>s+1)}
            style={{ display:'inline-flex', alignItems:'center', gap:8, padding:'0 24px', height:42, borderRadius:12, fontSize:14, fontWeight:700, color:'#fff', background: step===1&&!(title.trim()&&productCode.trim()&&checkType) ? '#D1D5DB' : 'linear-gradient(135deg,#F59E0B,#D97706)', border:'none', cursor: step===1&&!(title.trim()&&productCode.trim()&&checkType)?'not-allowed':'pointer', boxShadow: step===1&&!(title.trim()&&productCode.trim()&&checkType) ? 'none' : '0 4px 14px rgba(245,158,11,0.35)', transition:'all .15s' }}>
            Tiếp tục
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"/></svg>
          </button>
        ) : (
          <button type="button" disabled={submitting} onClick={handleSubmit}
            style={{ padding:'0 28px', height:42, borderRadius:12, fontSize:14, fontWeight:700, color:'#fff', background: submitting ? '#D1D5DB' : 'linear-gradient(135deg,#F59E0B,#D97706)', border:'none', cursor: submitting?'not-allowed':'pointer', boxShadow: submitting?'none':'0 4px 14px rgba(245,158,11,0.35)', transition:'all .15s' }}>
            {submitting?'Đang tạo...':'Xác nhận gửi →'}
          </button>
        )}
      </div>
    </div>
  )
}
