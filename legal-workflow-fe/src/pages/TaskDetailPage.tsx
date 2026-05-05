import { useEffect, useState, useCallback, useRef } from 'react'
import { useAuthStore } from '../stores/auth.store'
import { useTasksStore } from '../stores/tasksStore'
import { useParams, useNavigate } from 'react-router-dom'
import { useHeader } from '../components/layout/AppLayout'
import api from '../services/api'
import { LoadingSpinner } from '../components/ui/LoadingSpinner'
import type { ItemRiskResult } from '../services/trademarkAgent'
import '../styles/design-system.css'

/* ─── Interfaces ─── */
interface AIReviewResult { verdict: string; score: number; summary: string; checklist: { item: string; status: string; note: string }[]; docs_reviewed: string[]; model: string }
interface ProgressNode { tsi_id: string; tst_id: string; tst_name: string; tst_level: number; status: string; comment?: string; ai_review?: AIReviewResult | null; children?: ProgressNode[] }
interface Document { id?: string; tdi_id?: string; tsi_id?: string; file_name: string; file_url?: string; link_url?: string; version?: number; uploaded_by?: string; uploaded_at?: string }
interface EventLog { id?: string; created_at?: string; event_type?: string; emp_id?: string; event_data?: string }
interface Filter { filter_type?: string; filter_code?: string }
interface TaskInstance { tsi_id?: string; tsi_code?: string; title?: string; status?: string; priority?: string; due_date?: string; assigned_to?: string; created_at?: string; requested_by?: string }
interface TaskDetail { tsi: TaskInstance; progress: ProgressNode[]; documents: Document[]; events: EventLog[]; assignments: unknown[]; filters: Filter[] }

/* ─── Constants ─── */
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8100'

function resolveFileUrl(url: string | undefined, dl = false): string {
  if (!url) return ''
  const s = dl ? '?dl=1' : ''
  if (url.startsWith('gs://')) { const m = url.match(/^gs:\/\/[^/]+\/(.+)$/); if (m) { const p = m[1].split('/'); if (p.length >= 2) return `${API_BASE}/api/legal/task/${p[0]}/file/${p.slice(1).join('/')}${s}` }; return '' }
  if (url.startsWith('http')) return url + s
  if (url.startsWith('/api/')) return API_BASE + url + s
  return url
}

function findActiveL3(nodes: ProgressNode[]): ProgressNode | null {
  for (const l1 of nodes) for (const l2 of l1.children || []) for (const l3 of l2.children || [])
    if (['IN_PROGRESS', 'PENDING', 'REJECTED'].includes(l3.status)) return l3
  return null
}

/* ─── Score Ring ─── */
function ScoreRing({ score, size = 120 }: { score: number; size?: number }) {
  const r = (size - 14) / 2, c = 2 * Math.PI * r, p = (score / 100) * c
  const color = score >= 80 ? '#10B981' : score > 40 ? '#5B5BD6' : '#EF4444'
  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size/2} cy={size/2} r={r} stroke="var(--color-border)" strokeWidth={6} fill="none"/>
          <circle cx={size/2} cy={size/2} r={r} stroke={color} strokeWidth={6} fill="none" strokeDasharray={c} strokeDashoffset={c-p} strokeLinecap="round" className="transition-all duration-700"/>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span style={{ fontSize:28, fontWeight:800, color }}>{score}</span>
          <span style={{ fontSize:11, color:'#97A0AF', fontWeight:500, letterSpacing:'0.05em' }}>score</span>
        </div>
      </div>
    </div>
  )
}

/* ─── Component ─── */
export function TaskDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { setHeader } = useHeader()
  const authUser = useAuthStore(s => s.user)
  const isAdmin = authUser?.role === 'ADMIN'
  const invalidate = useTasksStore(s => s.invalidate)
  const updateTask = useTasksStore(s => s.updateTask)

  const [task, setTask] = useState<TaskDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<'info' | 'research' | 'review'>('info')
  const [reviewState, setReviewState] = useState<Record<string, { action: string; comment: string }>>({})
  const [savingId, setSavingId] = useState<string | null>(null)
  const [showUpload, setShowUpload] = useState(false)
  const [uploadFileName, setUploadFileName] = useState('')
  const [uploadFileUrl, setUploadFileUrl] = useState('')
  const [uploadLinkUrl, setUploadLinkUrl] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState(false)
  const [aiReviewingId, setAiReviewingId] = useState<string | null>(null)
  const [expandedAi, setExpandedAi] = useState<Record<string, boolean>>({})
  const [aiChecking, setAiChecking] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const [meta, setMeta] = useState<Record<string, string>>({})
  const [savingMeta, setSavingMeta] = useState(false)
  const [editingMeta, setEditingMeta] = useState(false)
  const [notifying, setNotifying] = useState(false)
  const [sendBackModal, setSendBackModal] = useState(false)
  const [sendBackNote, setSendBackNote] = useState('')
  const [emps, setEmps] = useState<{emp_code: string; emp_name: string}[]>([])
  const [reassigning, setReassigning] = useState(false)
  const [tmJobId, setTmJobId] = useState<string | null>(null)
  const [tmStatus, setTmStatus] = useState<'idle'|'pending'|'processing'|'completed'|'failed'>('idle')
  const [tmResult, setTmResult] = useState<ItemRiskResult[] | null>(null)

  /* ── Fetch ── */
  const fetchTask = useCallback(async () => {
    if (!id) return; setLoading(true); setError(null)
    try {
      const res = await api.get(`/api/legal/task/${id}`)
      let data = res.data?.data || res.data
      if (data?.tsi?.my_parent_task) { let rid = data.tsi.my_parent_task, s = 10; while (rid && s-- > 0) { const pr = await api.get(`/api/legal/task/${rid}`); const pd = pr.data?.data || pr.data; if (pd?.tsi?.my_parent_task) rid = pd.tsi.my_parent_task; else { data = pd; break } } }
      setTask(data)
      try { const mr = await api.get(`/api/legal/task/${data.tsi?.tsi_id || id}/metadata`); const md = mr.data?.data; if (md && typeof md === 'object') { setMeta(md); setEditingMeta(!Object.values(md).some((v: unknown) => v && String(v).trim())) } else setEditingMeta(true) } catch { setEditingMeta(true) }
      try { const er = await api.get('/api/legal/emp/assignable'); const ed = er.data?.data || er.data; if (Array.isArray(ed)) setEmps(ed.map((e: any) => ({ emp_code: e.emp_name, emp_name: e.display || e.emp_name }))) } catch {}
    } catch (err: any) { setError(err?.response?.data?.detail ? JSON.stringify(err.response.data.detail) : err?.message || 'Failed') }
    finally { setLoading(false) }
  }, [id])

  useEffect(() => { fetchTask() }, [fetchTask])

  // Invalidate dashboard cache when leaving this page — ensures status changes here are reflected on the kanban
  useEffect(() => {
    return () => { localStorage.removeItem('lww_dashboard_cache') }
  }, [])

  // Auto-detect trademark job from meta when component loads
  useEffect(() => {
    if (meta?.trademark_job_id && !tmJobId) {
      setTmJobId(meta.trademark_job_id as string)
      if (meta.trademark_status === 'completed') {
        setTmStatus('completed')
      } else {
        setTmStatus((meta.trademark_status as any) || 'pending')
      }
    }
  }, [meta, tmJobId])


  const tsi = task?.tsi, progress = task?.progress || [], documents = task?.documents || [], events = task?.events || [], filters = task?.filters || []
  const activeL3 = findActiveL3(progress), hasDocs = documents.length > 0
  const isLF240 = progress.some(l1 => l1.tst_id?.startsWith('TST-034') || l1.tst_name?.toLowerCase().includes('contract'))

  const typeKey = (() => {
    const hasTrademarkFilter = filters.some(f =>
      f.filter_type === 'APP_NAMES' ||
      f.filter_type === 'PLATFORM' ||
      f.filter_type === 'KEYWORDS'
    )
    const hasCopyrightFilter = filters.some(f =>
      f.filter_type === 'APP_NAME' ||
      f.filter_type === 'FILE_NAME' ||
      f.filter_type === 'NOTES'
    )
    if (hasTrademarkFilter) return 'trademark'
    if (hasCopyrightFilter) return 'copyright'
    const hasTrademarkNode = progress.some(l1 =>
      l1.tst_name?.toLowerCase().includes('trademark') ||
      l1.tst_id?.includes('TST-010')
    )
    if (hasTrademarkNode) return 'trademark'
    return 'copyright'
  })()
  const isTrademarkTask = typeKey === 'trademark'

  useEffect(() => { if (tsi) setHeader(tsi.title || 'Request Detail', `${tsi.tsi_code || ''} - ${tsi.status || ''}`) }, [tsi, setHeader])

  const getJobId = (): string | null => {
    if (!tsi?.tsi_id) return null

    // Source 1: backend metadata - exact match only
    if (meta?.trademark_job_id) return meta.trademark_job_id as string

    // Source 2: localStorage - ONLY exact key match for this specific task
    const exactKey = `tm_job_${tsi.tsi_id}`
    const stored = localStorage.getItem(exactKey)
    if (stored) {
      try {
        const val = JSON.parse(stored)
        if (val.jobId || val.tsiId === tsi.tsi_id) return tsi.tsi_id
      } catch {}
    }

    // For trademark tasks, tsi_id IS the polling key (backend uses tsi_id)
    if (isTrademarkTask) return tsi.tsi_id

    return null
  }

  useEffect(() => {
    if (!tsi?.tsi_id) return
    if (!isTrademarkTask) return

    const jobId = getJobId()

    if (!jobId) {
      setTmStatus('idle')
      return
    }

    setTmJobId(jobId)

    const exactKey = `tm_job_${tsi?.tsi_id}`
    const stored = localStorage.getItem(exactKey)
    if (stored) {
      try {
        const val = JSON.parse(stored)
        if (val.status === 'completed' && val.result) {
          setTmStatus('completed')
          setTmResult(val.result)
          return
        }
        setTmStatus(val.status || 'pending')
      } catch {}
    }

    const interval = setInterval(async () => {
      try {
        const { pollTrademarkStatus } = await import('../services/trademarkAgent')
        const data = await pollTrademarkStatus(tsi!.tsi_id!)
        setTmStatus(data.status as any)
        if (data.status === 'completed' && data.result?.results) {
          setTmResult(data.result.results)
          setTab('research')
          clearInterval(interval)
          const exactKey = `tm_job_${tsi!.tsi_id}`
          const existing = localStorage.getItem(exactKey)
          if (existing) {
            try {
              const val = JSON.parse(existing)
              localStorage.setItem(exactKey, JSON.stringify({
                ...val,
                status: 'completed',
                result: data.result.results
              }))
            } catch {}
          }
          const gate = getDecisionGate(data.result.results)
          if (gate.tier === 'low' && id) {
            try {
              console.log('[TM] Auto-approving task:', id)
              const approveRes = await api.post(`/api/legal/task/${id}/approve`, {
                comment: 'Auto-approved by AI: trademark check score >= 80'
              })
              console.log('[TM] Approve response:', JSON.stringify(approveRes.data))

              // Force refresh task
              const refreshed = await api.get(`/api/legal/task/${id}`)
              console.log('[TM] Refreshed task status:', refreshed.data?.data?.tsi?.status || refreshed.data?.data?.status)
              const taskData = refreshed.data?.data || refreshed.data
              if (taskData) {
                setTask(taskData)
              }

              if (id) updateTask(id, { status: 'APPROVED' })
              invalidate()

            } catch (e: any) {
              console.error('[TM] Auto-approve error:', e?.response?.data || e?.message)
              alert('[TM Debug] Approve failed: ' + (e?.response?.data?.error || e?.message))
            }
          }
        } else if (data.status === 'failed') {
          clearInterval(interval)
          console.error('[TM] Job failed, full response:', JSON.stringify(data))
          // Also show error message if available
          if (data.error) {
            setMsg('Trademark check thất bại: ' + data.error)
          }
        }
      } catch (e) {
        console.error('[TM] Poll error:', e)
      }
    }, 8000)

    return () => clearInterval(interval)
  }, [tsi?.tsi_id, meta, isTrademarkTask, id])

  // Auto-approve when tmResult is loaded (covers localStorage-restored results, not just fresh polling)
  useEffect(() => {
    // Wait for fetchTask() to populate `tsi` — otherwise the APPROVED/COMPLETED guard below
    // evaluates against `undefined` and re-POSTs /approve on every mount.
    if (!tmResult || !id || !isTrademarkTask || !tsi) return

    const score = Math.round(
      tmResult.reduce((a: number, r: any) => a + (r.overallConfidence || 0), 0) / tmResult.length
    )

    if (score < 80) return
    if (tsi.status === 'APPROVED' || tsi.status === 'COMPLETED') return

    // Auto-approve if not already approved
    const doApprove = async () => {
      try {
        console.log('[TM] Auto-approving on load, score:', score)
        await api.post(`/api/legal/task/${id}/approve`, {
          comment: `Auto-approved by AI: trademark check score ${score}/100`
        })
        // Refresh task status
        const refreshed = await api.get(`/api/legal/task/${id}`)
        const taskData = refreshed.data?.data || refreshed.data
        if (taskData) setTask(taskData)
        if (id) updateTask(id, { status: 'APPROVED' })
        invalidate()
        console.log('[TM] Auto-approve success')
      } catch (e: any) {
        console.error('[TM] Auto-approve failed:', e?.response?.data || e?.message)
      }
    }

    doApprove()
  }, [tmResult, id, isTrademarkTask, tsi?.status])

  /* ── Actions (condensed, same logic as before) ── */
  const act = async (fn: () => Promise<void>) => { setActionLoading(true); setMsg(null); try { await fn(); const sy = window.scrollY; await fetchTask(); requestAnimationFrame(() => window.scrollTo(0, sy)) } catch (e: any) { setMsg('Error: ' + (e?.response?.data?.message || 'Failed')) } finally { setActionLoading(false) } }

  const handleInlineAction = async (node: ProgressNode) => {
    const s = reviewState[node.tsi_id]; if (!s?.action) return
    if (s.action === 'REJECTED' && !s.comment?.trim()) { setMsg('Comment required for rejection'); return }
    setSavingId(node.tsi_id); setMsg(null)
    try {
      if (s.action === 'APPROVED') await api.post(`/api/legal/task/${node.tsi_id}/approve`)
      else await api.post(`/api/legal/task/${node.tsi_id}/reject`, { reason: s.comment })
      setMsg(`Step ${node.tst_name} ${s.action.toLowerCase()} successfully`)
      setReviewState(p => { const c = { ...p }; delete c[node.tsi_id]; return c })
      invalidate()
      const sy = window.scrollY; await fetchTask(); requestAnimationFrame(() => window.scrollTo(0, sy))
    } catch (e: any) { setMsg('Error: ' + (e?.response?.data?.message || 'Failed')) }
    finally { setSavingId(null) }
  }

  const handleSubmit = () => act(async () => { if (!activeL3) return; await api.post(`/api/legal/task/${activeL3.tsi_id}/approve`); setMsg('Submitted'); invalidate(); try { await api.post(`/api/legal/task/${activeL3.tsi_id}/ai-review`) } catch {} })
  const handleResubmit = () => act(async () => { if (!activeL3) return; await api.post(`/api/legal/task/${activeL3.tsi_id}/approve`); setMsg('Re-submitted'); invalidate(); try { await api.post(`/api/legal/task/${activeL3.tsi_id}/ai-review`) } catch {} })

  const handleSendBack = async () => {
    if (!task) return; setSendBackModal(false); setNotifying(true); setMsg(null)
    const rej: any[] = []; for (const l1 of progress) for (const l2 of l1.children || []) for (const l3 of l2.children || []) if (l3.status === 'REJECTED') rej.push({ name: l3.tst_name, comment: l3.comment || 'Rejected' })
    try { await api.post(`/api/legal/task/${task.tsi?.tsi_id}/send-back`, { tsi_id: task.tsi?.tsi_id, rejected_steps: rej }); setMsg('Feedback sent'); invalidate() } catch { setMsg('Error sending') } finally { setNotifying(false) }
  }

  const handleNotify = async () => { if (!task) return; setNotifying(true); setMsg(null); try { await api.post(`/api/legal/task/${task.tsi?.tsi_id}/notify-reviewer`); setMsg('Notification sent') } catch { setMsg('Error') } finally { setNotifying(false) } }

  const handleUpload = async () => {
    if (!activeL3) return
    const file = fileRef.current?.files?.[0]
    if (file) {
      await act(async () => { const fd = new FormData(); fd.append('file', file); fd.append('tdt_id', 'TDT-001'); if (uploadLinkUrl.trim()) fd.append('link_url', uploadLinkUrl.trim()); await api.post(`/api/legal/task/${activeL3.tsi_id}/upload-file`, fd, { headers: { 'Content-Type': 'multipart/form-data' } }); setMsg('Uploaded'); setShowUpload(false); setUploadFileName(''); setUploadFileUrl(''); setUploadLinkUrl(''); if (fileRef.current) fileRef.current.value = '' })
    } else if (uploadLinkUrl.trim() || uploadFileUrl.trim()) {
      await act(async () => { await api.post(`/api/legal/task/${activeL3.tsi_id}/document`, { tdt_id: 'TDT-001', file_name: uploadFileName.trim() || 'document', file_url: uploadFileUrl.trim() || uploadLinkUrl.trim(), link_url: uploadLinkUrl.trim() }); setMsg('Saved'); setShowUpload(false); setUploadFileName(''); setUploadFileUrl(''); setUploadLinkUrl('') })
    } else setMsg('Please select a file or enter a URL')
  }

  const handleDeleteDoc = async (doc: Document) => { const did = doc.tdi_id || doc.id, dtsi = doc.tsi_id || activeL3?.tsi_id; if (!did || !dtsi || !window.confirm(`Delete "${doc.file_name}"?`)) return; try { await api.delete(`/api/legal/task/${dtsi}/document/${did}`); setMsg('Deleted'); await fetchTask() } catch { setMsg('Delete failed') } }
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; if (f) { setUploadFileName(f.name); setUploadFileUrl(`uploads/${f.name}`) } }

  const handleAiCheck = async () => { if (!activeL3) return; setAiChecking(true); setMsg(null); try { await api.post(`/api/legal/task/${activeL3.tsi_id}/ai-review`) } catch (e: any) { setMsg('AI Error: ' + (e?.response?.data?.message || 'Failed')) } finally { setAiChecking(false) } }
  const triggerAi = async (tsiId: string) => { setAiReviewingId(tsiId); setMsg(null); try { await api.post(`/api/legal/task/${tsiId}/ai-review`); setMsg('AI review done'); await fetchTask() } catch (e: any) { setMsg('AI Error: ' + (e?.response?.data?.message || 'Failed')) } finally { setAiReviewingId(null) } }
  const saveMeta = async () => { if (!id) return; setSavingMeta(true); setMsg(null); try { await api.put(`/api/legal/task/${id}/metadata`, meta); setMsg('Saved'); setEditingMeta(false) } catch (e: any) { setMsg('Error: ' + (e?.response?.data?.message || 'Failed')) } finally { setSavingMeta(false) } }
  const reassign = async (code: string) => { if (!id || !code) return; setReassigning(true); setMsg(null); try { await api.put(`/api/legal/task/${id}/reassign`, { new_emp_code: code }); setMsg('Reassigned'); invalidate(); await fetchTask() } catch (e: any) { setMsg('Error: ' + (e?.response?.data?.message || 'Failed')) } finally { setReassigning(false) } }

  /* ── Computed ── */
  const sources = (() => { const s: { name: string; ok: boolean }[] = []; for (const l1 of progress) for (const l2 of l1.children || []) for (const l3 of l2.children || []) s.push({ name: l3.tst_name, ok: ['APPROVED', 'COMPLETED'].includes(l3.status) }); return s })()

  /* ── Loading / Error ── */
  if (loading) return <LoadingSpinner label="Đang tải..." testId="loading-state" />
  if (error || !task) return (
    <div style={{padding:20}}>
      <button style={{display:'flex',alignItems:'center',gap:5,fontSize:13,fontWeight:500,color:'#5E6C84',background:'none',border:'none',cursor:'pointer',marginBottom:16}} onClick={()=>{invalidate(); navigate(-1)}}>
        <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"/></svg>
        Quay lại
      </button>
      <div style={{background:'#fff',borderRadius:10,border:'1px solid #FFBDAD',padding:24,textAlign:'center',color:'#BF2600',fontSize:14}}>{error||'Not found'}</div>
    </div>
  )

  const TYPE_STYLE: Record<string,{bg:string,color:string,label:string}> = {
    trademark: {bg:'#DEEBFF',color:'#0747A6',label:'Trademark'},
    copyright: {bg:'#EAE6FF',color:'#403294',label:'Copyright'},
    policy:    {bg:'#E3FCEF',color:'#006644',label:'Policy'},
    contract:  {bg:'#FFF0B3',color:'#172B4D',label:'Contract'},
  }
  const STATUS_STYLE_MAP: Record<string,{bg:string,color:string,dot:string,label:string}> = {
    PENDING:        {bg:'#FFF7E6',color:'#974F0C',dot:'#FFAB00',label:'Đang chờ'},
    IN_PROGRESS:    {bg:'#E8F0FF',color:'#0052CC',dot:'#0065FF',label:'Đang xử lý'},
    SUBMITTED:      {bg:'#EAE6FF',color:'#403294',dot:'#6554C0',label:'Đã gửi duyệt'},
    APPROVED:       {bg:'#E3FCEF',color:'#006644',dot:'#36B37E',label:'Đã duyệt'},
    REJECTED:       {bg:'#FFEBE6',color:'#BF2600',dot:'#FF5630',label:'Từ chối'},
    COMPLETED:      {bg:'#E3FCEF',color:'#006644',dot:'#36B37E',label:'Hoàn thành'},
    PENDING_REVIEW: {bg:'#EAE6FF',color:'#403294',dot:'#6554C0',label:'Chờ review'},
  }
  const displayStatus = isTrademarkTask && tmResult && tmResult.length > 0 &&
    Math.round(tmResult.reduce((a:number,r:any) => a + (r.overallConfidence||0), 0) / tmResult.length) >= 80
    ? 'APPROVED'
    : tsi?.status
  const tsiStatus = displayStatus || ''
  const tsMap = STATUS_STYLE_MAP[tsiStatus] || {bg:'#F4F5F7',color:'#5E6C84',dot:'#97A0AF',label:tsiStatus}
  const tMap = TYPE_STYLE[typeKey] || TYPE_STYLE.copyright

  const handleExportText = () => {
    const content = [
      `TRADEMARK CHECK REPORT`,
      `Task: ${tsi?.title || ''}`,
      `Code: ${tsi?.tsi_code || ''}`,
      `Date: ${new Date().toLocaleDateString('vi-VN')}`,
      ``,
      ...(tmResult || []).map(item => [
        `---`,
        `Field: ${item.field}`,
        `Label: ${item.label}`,
        `Risk: ${item.overallRisk}`,
        `Score: ${item.overallConfidence}/100`,
        ``,
        `Analysis:`,
        item.overallReasoning,
        ``,
        `Recommendations:`,
        ...(item.recommendations || []).map((r: string) => `- ${r}`),
        ``,
        `Sources:`,
        ...(item.sourceRisks || []).map((s: any) => `- ${s.source}: ${s.riskLevel} (${s.hits?.length || 0} hits)`),
      ].join('\n'))
    ].join('\n')

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `trademark-report-${tsi?.tsi_code || 'export'}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  function getDecisionGate(results: any[]): { tier: 'high'|'medium'|'low'; avgScore: number } {
    if (!results || results.length === 0) return { tier: 'low', avgScore: 0 }
    const scores = results.map(r => r.overallConfidence || 0)
    const avg = Math.round(scores.reduce((a,b) => a+b, 0) / scores.length)
    if (avg <= 40) return { tier: 'high', avgScore: avg }
    if (avg < 80) return { tier: 'medium', avgScore: avg }
    return { tier: 'low', avgScore: avg }
  }

  return (
    <div data-testid="task-detail-page" style={{display:'flex',flexDirection:'column',gap:12}}>

      {/* Back */}
      <button style={{display:'inline-flex',alignItems:'center',gap:5,fontSize:13,fontWeight:500,color:'#5E6C84',background:'none',border:'none',cursor:'pointer',padding:0,width:'fit-content'}} onClick={()=>{invalidate(); navigate(-1)}}>
        <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"/></svg>
        Quay lại danh sách
      </button>

      {/* Toast */}
      {msg && (
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'10px 16px',borderRadius:8,fontSize:13,fontWeight:500,background:msg.startsWith('Error')?'#FFEBE6':'#E3FCEF',color:msg.startsWith('Error')?'#BF2600':'#006644',border:`1px solid ${msg.startsWith('Error')?'#FFBDAD':'#ABF5D1'}`}}>
          <span>{msg}</span>
          <button style={{fontSize:12,opacity:.6,background:'none',border:'none',cursor:'pointer',marginLeft:12}} onClick={()=>setMsg(null)}>✕</button>
        </div>
      )}

      {/* Header bar */}
      <div style={{background:'#fff',borderRadius:10,border:'1px solid rgba(9,30,66,.08)',padding:'14px 20px',display:'flex',alignItems:'center',gap:16}}>
        <div style={{flex:1}}>
          <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:5}}>
            <span style={{fontSize:11,fontFamily:'monospace',color:'#97A0AF',background:'#F4F5F7',padding:'2px 8px',borderRadius:4}}>{tsi?.tsi_code}</span>
            <span style={{fontSize:11,color:'#97A0AF'}}>·</span>
            <span style={{fontSize:11,fontWeight:700,padding:'2px 8px',borderRadius:4,background:tMap.bg,color:tMap.color}}>{tMap.label}</span>
          </div>
          <h2 style={{fontSize:20,fontWeight:800,color:'#172B4D',letterSpacing:'-0.5px',margin:0}}>{tsi?.title}</h2>
        </div>
        <span style={{fontSize:12,fontWeight:700,padding:'5px 14px',borderRadius:20,background:tsMap.bg,color:tsMap.color,display:'inline-flex',alignItems:'center',gap:5,flexShrink:0}}>
          <span style={{width:6,height:6,borderRadius:'50%',background:tsMap.dot}}/>
          {tsMap.label}
        </span>
      </div>

      {/* Next action banner — show when not completed and has activeL3 */}
      {tsi?.status !== 'COMPLETED' && activeL3 && !(isTrademarkTask && tmStatus === 'completed') && (
        <div style={{background:'#0052CC',borderRadius:10,padding:'14px 18px',display:'flex',alignItems:'center',gap:14}}>
          <div style={{width:36,height:36,background:'rgba(255,255,255,.2)',borderRadius:8,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
            <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z"/></svg>
          </div>
          <div style={{flex:1}}>
            <p style={{fontSize:13,fontWeight:700,color:'#fff',margin:'0 0 2px'}}>
              {isTrademarkTask
                ? 'AI đang kiểm tra nhãn hiệu tự động'
                : 'Bước tiếp theo: Upload tài liệu và gửi duyệt'}
            </p>
            <p style={{fontSize:12,color:'rgba(255,255,255,.75)',margin:'2px 0 0'}}>
              {isTrademarkTask
                ? `${activeL3.tst_name} · Đang kiểm tra nhãn hiệu`
                : `${activeL3.tst_name} · ${tsMap.label}`}
            </p>
          </div>
          {!isTrademarkTask && (
            <button style={{background:'#fff',color:'#0052CC',fontSize:13,fontWeight:700,padding:'7px 16px',borderRadius:8,border:'none',cursor:'pointer',whiteSpace:'nowrap' as const,flexShrink:0}} onClick={()=>setShowUpload(!showUpload)}>
              Tải tài liệu →
            </button>
          )}
          {isTrademarkTask && (tmStatus==='pending'||tmStatus==='processing') && (
            <div style={{display:'flex',alignItems:'center',gap:8,background:'rgba(255,255,255,0.15)',padding:'6px 14px',borderRadius:8,flexShrink:0}}>
              <div style={{width:14,height:14,border:'2px solid #fff',borderTopColor:'transparent',borderRadius:'50%',animation:'spin 0.8s linear infinite'}}/>
              <span style={{fontSize:12,fontWeight:600,color:'#fff'}}>Đang chạy...</span>
            </div>
          )}
        </div>
      )}

      {/* Warning if no docs */}
      {tsi?.status !== 'COMPLETED' && !hasDocs && !isTrademarkTask && (
        <div style={{background:'#FFFAE6',border:'1px solid #FFE380',borderRadius:8,padding:'10px 14px',display:'flex',alignItems:'flex-start',gap:10}}>
          <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="#974F0C" strokeWidth={2} style={{flexShrink:0,marginTop:1}}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"/></svg>
          <div>
            <p style={{fontSize:12,fontWeight:700,color:'#974F0C',margin:0}}>Chưa có tài liệu</p>
            <p style={{fontSize:12,color:'#974F0C',margin:'2px 0 0'}}>Upload file tài liệu để AI có thể tiến hành kiểm tra.</p>
          </div>
        </div>
      )}

      {/* 2-col layout */}
      <div style={{display:'grid',gridTemplateColumns:'1fr 280px',gap:12,alignItems:'start'}}>

        {/* LEFT */}
        <div style={{display:'flex',flexDirection:'column',gap:10}}>

          {/* Tab bar */}
          <div style={{display:'flex',gap:2,background:'#F4F5F7',padding:3,borderRadius:8,width:'fit-content'}}>
            {(['info','research','review'] as const).map(t => (
              <button key={t} onClick={()=>setTab(t)} style={{padding:'6px 18px',borderRadius:6,fontSize:13,fontWeight:600,border:'none',cursor:'pointer',transition:'all .15s',background:tab===t?'#fff':'transparent',color:tab===t?'#172B4D':'#6B778C',boxShadow:tab===t?'0 1px 4px rgba(9,30,66,.12)':'none'}}>
                {t==='info'?'Thông tin':t==='research'?'Nghiên cứu':'Đánh giá'}
              </button>
            ))}
          </div>

          {/* INFO TAB */}
          {tab==='info' && (
            <div style={{display:'flex',flexDirection:'column',gap:10}}>
              <Card title="Thông tin cơ bản" testId="task-info-header">
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
                  {[
                    {label:'Order ID', value:tsi?.tsi_id, mono:true},
                    {label:'Tiêu đề', value:tsi?.title},
                    {label:'Priority', value:tsi?.priority},
                    {label:'Ngày tạo', value:tsi?.created_at?new Date(tsi.created_at).toLocaleDateString('vi-VN'):'-'},
                  ].map(f => (
                    <div key={f.label} style={{padding:'10px 12px',background:'#FAFBFC',borderRadius:8,border:'1px solid #F4F5F7'}}>
                      <p style={{fontSize:10,fontWeight:700,color:'#97A0AF',textTransform:'uppercase' as const,letterSpacing:'.06em',margin:'0 0 4px'}}>{f.label}</p>
                      <p style={{fontSize:13,fontWeight:600,color:'#172B4D',margin:0,fontFamily:f.mono?'monospace':'inherit'}}>{f.value||'-'}</p>
                    </div>
                  ))}
                  <div style={{padding:'10px 12px',background:'#FAFBFC',borderRadius:8,border:'1px solid #F4F5F7'}}>
                    <p style={{fontSize:10,fontWeight:700,color:'#97A0AF',textTransform:'uppercase' as const,letterSpacing:'.06em',margin:'0 0 4px'}}>Trạng thái</p>
                    <span style={{fontSize:12,fontWeight:700,padding:'3px 9px',borderRadius:6,background:tsMap.bg,color:tsMap.color,display:'inline-flex',alignItems:'center',gap:4}}>
                      <span style={{width:6,height:6,borderRadius:'50%',background:tsMap.dot}}/>{tsMap.label}
                    </span>
                  </div>
                  {!(isTrademarkTask && tmResult && tmResult.length > 0 &&
                    Math.round(tmResult.reduce((a:number,r:any)=>a+(r.overallConfidence||0),0)/tmResult.length) >= 80
                  ) && (
                    <div style={{padding:'10px 12px',background:'#FAFBFC',borderRadius:8,border:'1px solid #F4F5F7'}}>
                      <p style={{fontSize:10,fontWeight:700,color:'#97A0AF',textTransform:'uppercase' as const,letterSpacing:'.06em',margin:'0 0 6px'}}>Assigned To</p>
                      {isAdmin && emps.length > 0 ? (
                        <select style={{border:'1px solid #DFE1E6',borderRadius:6,padding:'4px 8px',fontSize:13,color:'#172B4D',background:'#fff',width:'100%'}} value={tsi?.assigned_to||''} onChange={e=>reassign(e.target.value)} disabled={reassigning}>
                          <option value="">-- Chọn --</option>
                          {emps.map(e=><option key={e.emp_code} value={e.emp_code}>{e.emp_name}</option>)}
                        </select>
                      ) : <p style={{fontSize:13,fontWeight:600,color:'#172B4D',margin:0}}>{tsi?.assigned_to||'-'}</p>}
                    </div>
                  )}
                </div>
                {filters.length > 0 && (
                  <div style={{display:'flex',flexWrap:'wrap',gap:6,marginTop:12,paddingTop:12,borderTop:'1px solid #F4F5F7'}}>
                    {filters.map((f,i)=><span key={i} style={{fontSize:11,fontWeight:600,padding:'3px 8px',borderRadius:4,background:'#F4F5F7',color:'#5E6C84'}}>{f.filter_type}: {f.filter_code}</span>)}
                  </div>
                )}
              </Card>

              {isLF240 && (
                <Card title="Thông tin bổ sung" testId="lf240-fields" action={!editingMeta?<button style={{fontSize:12,fontWeight:600,color:'#0052CC',background:'none',border:'none',cursor:'pointer'}} onClick={()=>setEditingMeta(true)}>Chỉnh sửa</button>:undefined}>
                  <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
                    {[{k:'requester_phone',l:'Requester Phone'},{k:'manager_email',l:'Manager Email'},{k:'partner_phone',l:'Partner Phone'},{k:'partner_contact_email',l:'Partner Contact'},{k:'partner_contract_email',l:'Contract Email'},{k:'pe_code',l:'PE Code'}].map(f=>(
                      <div key={f.k} style={{padding:'10px 12px',background:'#FAFBFC',borderRadius:8,border:'1px solid #F4F5F7'}}>
                        <p style={{fontSize:10,fontWeight:700,color:'#97A0AF',textTransform:'uppercase' as const,letterSpacing:'.06em',margin:'0 0 4px'}}>{f.l}</p>
                        {editingMeta
                          ? <input type="text" style={{width:'100%',border:'1px solid #DFE1E6',borderRadius:6,padding:'4px 8px',fontSize:13,color:'#172B4D'}} value={meta[f.k]||''} onChange={e=>setMeta(p=>({...p,[f.k]:e.target.value}))}/>
                          : <p style={{fontSize:13,fontWeight:600,color:'#172B4D',margin:0}}>{meta[f.k]||<span style={{color:'#97A0AF',fontStyle:'italic'}}>-</span>}</p>}
                      </div>
                    ))}
                  </div>
                  {editingMeta && <div style={{display:'flex',gap:8,marginTop:12}}><button style={{padding:'7px 16px',background:'#0052CC',color:'#fff',borderRadius:8,border:'none',fontSize:13,fontWeight:600,cursor:'pointer'}} disabled={savingMeta} onClick={saveMeta}>{savingMeta?'Đang lưu...':'Lưu'}</button><button style={{padding:'7px 12px',background:'none',border:'none',color:'#6B778C',fontSize:13,cursor:'pointer'}} onClick={()=>setEditingMeta(false)}>Huỷ</button></div>}
                </Card>
              )}

              <Card title={`Tài liệu (${documents.length})`} testId="documents-section">
                {documents.length > 0 ? (
                  <div style={{display:'flex',flexDirection:'column',gap:6}}>
                    {documents.map((doc,i)=>(
                      <div key={doc.tdi_id||doc.id||i} style={{display:'flex',alignItems:'center',gap:10,padding:'9px 12px',borderRadius:8,background:'#FAFBFC',border:'1px solid #F4F5F7'}}>
                        <div style={{width:32,height:32,borderRadius:6,background:'#DEEBFF',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                          <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="#0747A6" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"/></svg>
                        </div>
                        <div style={{flex:1,minWidth:0}}>
                          <p style={{fontSize:13,fontWeight:600,color:'#172B4D',margin:0,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap' as const}}>{doc.file_name}</p>
                          <p style={{fontSize:11,color:'#97A0AF',margin:'2px 0 0'}}>{doc.uploaded_by||'-'}</p>
                        </div>
                        <div style={{display:'flex',gap:8,alignItems:'center'}}>
                          {(doc.link_url||doc.file_url)&&<a href={doc.link_url||resolveFileUrl(doc.file_url)} target="_blank" rel="noopener noreferrer" style={{fontSize:12,fontWeight:600,color:'#0052CC',textDecoration:'none'}}>Xem</a>}
                          {tsi?.status!=='COMPLETED'&&<button style={{fontSize:12,fontWeight:600,color:'#BF2600',background:'none',border:'none',cursor:'pointer'}} onClick={()=>handleDeleteDoc(doc)}>Xoá</button>}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{textAlign:'center' as const,padding:'24px',color:'#97A0AF',fontSize:13}}>
                    <p style={{margin:'0 0 4px',fontWeight:500}}>Chưa có tài liệu</p>
                    <p style={{fontSize:12}}>Upload file để bắt đầu kiểm tra</p>
                  </div>
                )}
              </Card>
            </div>
          )}

          {/* RESEARCH TAB */}
          {tab==='research' && (
            <div style={{display:'flex',flexDirection:'column',gap:10}}>
              {isTrademarkTask && (
                <div style={{marginBottom:12}}>
                  {(tmStatus==='pending'||tmStatus==='processing') && (
                    <div style={{background:'#E8F0FF',border:'1px solid #B3D4FF',borderRadius:10,padding:'14px 18px',display:'flex',alignItems:'center',gap:14}}>
                      <div style={{width:32,height:32,border:'3px solid #0052CC',borderTopColor:'transparent',borderRadius:'50%',animation:'spin 0.8s linear infinite',flexShrink:0}}/>
                      <div>
                        <p style={{fontSize:14,fontWeight:700,color:'#0052CC',margin:'0 0 2px'}}>AI đang kiểm tra nhãn hiệu...</p>
                        <p style={{fontSize:12,color:'#5E6C84',margin:0}}>Đang tìm kiếm trên USPTO, WIPO, VietnamIP. Thường mất 7-10 phút. Trang tự cập nhật.</p>
                      </div>
                    </div>
                  )}
                  {tmStatus==='failed' && (
                    <div style={{background:'#FFEBE6',border:'1px solid #FFBDAD',borderRadius:10,padding:'12px 16px',fontSize:13,color:'#BF2600'}}>
                      Kiểm tra thất bại. Vui lòng tạo lại order.
                    </div>
                  )}
                </div>
              )}
              {isTrademarkTask && (
                <div style={{background:'#fff', borderRadius:10, border:'1px solid #EBECF0', padding:'16px 20px', marginBottom:12}}>
                  <div style={{display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom: tmStatus==='pending'||tmStatus==='processing' ? 10 : 0}}>
                    <p style={{fontSize:14, fontWeight:700, color:'#172B4D', margin:0}}>Tiến trình Agent</p>
                    <span style={{fontSize:12, fontWeight:600, padding:'3px 10px', borderRadius:20,
                      background: tmStatus==='completed' ? '#E3FCEF' : tmStatus==='failed' ? '#FFEBE6' : '#E8F0FF',
                      color: tmStatus==='completed' ? '#006644' : tmStatus==='failed' ? '#BF2600' : '#0052CC'
                    }}>
                      {tmStatus==='completed' ? '✓ Hoàn tất' : tmStatus==='failed' ? '✗ Thất bại' : tmStatus==='processing' ? 'Đang xử lý...' : 'Đang chờ...'}
                    </span>
                  </div>
                  {(tmStatus==='pending'||tmStatus==='processing') && (
                    <div style={{height:4, background:'#EBECF0', borderRadius:2, overflow:'hidden'}}>
                      <div style={{height:'100%', background:'#0052CC', borderRadius:2, width: tmStatus==='processing' ? '60%' : '20%', transition:'width 0.5s ease'}}/>
                    </div>
                  )}
                </div>
              )}

              {isAdmin && !isTrademarkTask && (
                <Card title="Chi tiết tiến trình" testId="progress-tree-section">
                  {progress.map(l1=>(
                    <div key={l1.tsi_id} style={{marginBottom:16}}>
                      <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:8,padding:'8px 10px',background:'#FAFBFC',borderRadius:6}}>
                        <div style={{width:8,height:8,borderRadius:2,background:['APPROVED','COMPLETED'].includes(l1.status)?'#36B37E':l1.status==='REJECTED'?'#FF5630':'#FFAB00',flexShrink:0}}/>
                        <span style={{fontSize:13,fontWeight:700,color:'#172B4D',flex:1}}>{l1.tst_name}</span>
                        <span style={{fontSize:11,fontWeight:700,padding:'2px 8px',borderRadius:4,background:(STATUS_STYLE_MAP[l1.status]||{bg:'#F4F5F7'}).bg,color:(STATUS_STYLE_MAP[l1.status]||{color:'#5E6C84'}).color}}>{(STATUS_STYLE_MAP[l1.status]||{label:l1.status}).label}</span>
                      </div>
                      {(l1.children||[]).map(l2=>(
                        <div key={l2.tsi_id} style={{marginLeft:16,marginBottom:8}}>
                          <p style={{fontSize:12,fontWeight:600,color:'#5E6C84',margin:'0 0 6px'}}>{l2.tst_name}</p>
                          {(l2.children||[]).map((l3:any,idx:number)=>{
                            const done=['APPROVED','COMPLETED','REJECTED','SUBMITTED'].includes(l3.status)
                            const prevDone=(l2.children||[]).slice(0,idx).every((p:any)=>['APPROVED','COMPLETED','REJECTED','SUBMITTED'].includes(p.status))
                            const editable=!done&&prevDone&&isAdmin
                            const rs=reviewState[l3.tsi_id]||{action:'',comment:''}
                            const l3Map=STATUS_STYLE_MAP[l3.status]||{bg:'#F4F5F7',color:'#5E6C84',dot:'#97A0AF',label:l3.status}
                            return (
                              <div key={l3.tsi_id} style={{marginLeft:12,marginBottom:4}}>
                                <div style={{display:'flex',alignItems:'center',gap:8,padding:'7px 10px',borderRadius:6,background:'#fff',border:'1px solid #F4F5F7'}}>
                                  <div style={{width:7,height:7,borderRadius:'50%',background:l3Map.dot,flexShrink:0}}/>
                                  <span style={{fontSize:13,color:'#172B4D',flex:1}}>{l3.tst_name}</span>
                                  <span style={{fontSize:11,fontWeight:700,padding:'2px 7px',borderRadius:4,background:l3Map.bg,color:l3Map.color}}>{l3Map.label}</span>
                                  {editable && (
                                    <div style={{display:'flex',gap:5,marginLeft:4}}>
                                      <select style={{border:'1px solid #DFE1E6',borderRadius:4,padding:'2px 6px',fontSize:11}} value={rs.action} onChange={e=>setReviewState(p=>({...p,[l3.tsi_id]:{...p[l3.tsi_id],action:e.target.value,comment:p[l3.tsi_id]?.comment||''}}))}>
                                        <option value="">--</option><option value="APPROVED">Duyệt</option><option value="REJECTED">Từ chối</option>
                                      </select>
                                      <input type="text" style={{border:'1px solid #DFE1E6',borderRadius:4,padding:'2px 6px',fontSize:11,width:80}} placeholder="Ghi chú..." value={rs.comment} onChange={e=>setReviewState(p=>({...p,[l3.tsi_id]:{...p[l3.tsi_id],action:p[l3.tsi_id]?.action||'',comment:e.target.value}}))}/>
                                      {rs.action&&<button style={{padding:'2px 8px',background:'#0052CC',color:'#fff',borderRadius:4,border:'none',fontSize:11,fontWeight:600,cursor:'pointer'}} disabled={savingId===l3.tsi_id} onClick={()=>handleInlineAction(l3)}>{savingId===l3.tsi_id?'...':'Lưu'}</button>}
                                    </div>
                                  )}
                                </div>
                                {l3.ai_review && (
                                  <div style={{marginLeft:16,marginTop:4}}>
                                    <button style={{fontSize:11,padding:'2px 8px',borderRadius:4,fontWeight:600,cursor:'pointer',border:'none',background:l3.ai_review.verdict==='PASS'?'#E3FCEF':'#FFEBE6',color:l3.ai_review.verdict==='PASS'?'#006644':'#BF2600'}} onClick={()=>setExpandedAi(p=>({...p,[l3.tsi_id]:!p[l3.tsi_id]}))}>
                                      AI: {l3.ai_review.verdict} ({l3.ai_review.score}) {expandedAi[l3.tsi_id]?'▲':'▼'}
                                    </button>
                                    {expandedAi[l3.tsi_id]&&<div style={{marginTop:6,background:'#FAFBFC',borderRadius:6,padding:'10px 12px',fontSize:12,color:'#344563'}}><p style={{marginBottom:6}}>{l3.ai_review.summary}</p>{l3.ai_review.checklist?.map((c:any,ci:number)=><p key={ci} style={{margin:'2px 0',color:c.status==='pass'?'#006644':'#BF2600'}}>{c.status==='pass'?'✓':'✗'} {c.item}</p>)}</div>}
                                  </div>
                                )}
                                {isAdmin&&l3.status==='SUBMITTED'&&!l3.ai_review&&(
                                  <div style={{marginLeft:16,marginTop:4}}>
                                    <button style={{fontSize:11,padding:'3px 10px',borderRadius:4,fontWeight:600,cursor:'pointer',border:'none',background:'#E8F0FF',color:'#0052CC'}} disabled={aiReviewingId===l3.tsi_id} onClick={()=>triggerAi(l3.tsi_id)}>{aiReviewingId===l3.tsi_id?'Đang chạy...':'Chạy AI Review'}</button>
                                  </div>
                                )}
                              </div>
                            )
                          })}
                        </div>
                      ))}
                    </div>
                  ))}
                </Card>
              )}

              <Card title="Phân tích AI — Trademark Check">
                {tmStatus==='pending'||tmStatus==='processing' ? (
                  <div style={{display:'flex',flexDirection:'column',alignItems:'center',padding:'32px',gap:14}}>
                    <div style={{width:40,height:40,border:'3px solid #0052CC',borderTopColor:'transparent',borderRadius:'50%',animation:'spin 0.8s linear infinite'}}/>
                    <p style={{fontSize:14,fontWeight:700,color:'#172B4D',margin:0}}>AI đang kiểm tra nhãn hiệu...</p>
                    <p style={{fontSize:12,color:'#97A0AF',margin:0,textAlign:'center'as const}}>Đang tra cứu WIPO, USPTO, VietnamIP và Google. Thường mất 7–10 phút.</p>
                  </div>
                ) : tmStatus==='failed' ? (
                  <div style={{padding:'16px',background:'#FFEBE6',borderRadius:8}}>
                    <p style={{fontSize:13,color:'#BF2600',margin:0,fontWeight:600}}>Kiểm tra thất bại</p>
                    <p style={{fontSize:12,color:'#BF2600',margin:'4px 0 0',opacity:.8}}>Vui lòng thử lại hoặc liên hệ Legal team.</p>
                  </div>
                ) : tmResult && tmResult.length > 0 ? (
                  <div style={{display:'flex',flexDirection:'column',gap:12}}>
                    {tmResult.map((item:any, i:number) => {
                      const score = item.overallConfidence || 0
                      const tier = score <= 40 ? 'high' : score < 80 ? 'medium' : 'low'
                      const cfg = {
                        high:   {hdrBg:'#FFEBE6', badgeBg:'#FF5630', badgeText:'⚠ Rủi ro cao',   scoreColor:'#BF2600', verdict:'Không khả dụng'},
                        medium: {hdrBg:'#FFF7E6', badgeBg:'#FFAB00', badgeText:'⚡ Cần xem xét',  scoreColor:'#974F0C', verdict:'Legal đang review'},
                        low:    {hdrBg:'#E3FCEF', badgeBg:'#36B37E', badgeText:'✓ Khả dụng',      scoreColor:'#006644', verdict:'Tự động duyệt'},
                      }[tier]

                      return (
                        <div key={i} style={{borderRadius:10,border:'1px solid #EBECF0',overflow:'hidden'}}>
                          {/* Header */}
                          <div style={{padding:'16px 20px',background:cfg.hdrBg,display:'flex',alignItems:'center',gap:12}}>
                            <div style={{flex:1}}>
                              <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:4}}>
                                <span style={{fontSize:11,fontWeight:800,padding:'3px 10px',borderRadius:20,background:cfg.badgeBg,color:'#fff'}}>{cfg.badgeText}</span>
                                <span style={{fontSize:12,color:'rgba(0,0,0,.45)'}}>{item.label}</span>
                              </div>
                              <div style={{fontSize:32,fontWeight:800,color:cfg.scoreColor,lineHeight:1}}>
                                {score}<span style={{fontSize:14,fontWeight:400,color:'rgba(0,0,0,.3)'}}>/100</span>
                              </div>
                            </div>
                            <div style={{textAlign:'right'as const}}>
                              <div style={{fontSize:11,color:'rgba(0,0,0,.4)',marginBottom:2}}>Kết luận</div>
                              <div style={{fontSize:13,fontWeight:700,color:cfg.scoreColor}}>{cfg.verdict}</div>
                            </div>
                          </div>

                          {/* Reasoning */}
                          {item.overallReasoning && (
                            <div style={{padding:'14px 20px',background:'#fff',fontSize:13,color:'#344563',lineHeight:1.6,borderBottom:'1px solid #F4F5F7'}}>
                              {item.overallReasoning}
                            </div>
                          )}

                          {/* Actions */}
                          <div style={{padding:'14px 20px',background:'#fff',display:'flex',gap:8,borderBottom:'1px solid #F4F5F7'}}>
                            {tier==='low' && (
                              <button style={{flex:1,padding:'10px',borderRadius:8,border:'none',background:'#36B37E',color:'#fff',fontSize:13,fontWeight:700,cursor:'pointer'}}>
                                Tên an toàn để sử dụng ✓
                              </button>
                            )}
                            {tier==='medium' && (
                              <button style={{flex:1,padding:'10px',borderRadius:8,border:'none',background:'#FFAB00',color:'#fff',fontSize:13,fontWeight:700,cursor:'pointer'}}>
                                Chờ Legal xác nhận (24h)
                              </button>
                            )}
                            {tier==='high' && (
                              <button style={{flex:1,padding:'10px',borderRadius:8,border:'none',background:'#0052CC',color:'#fff',fontSize:13,fontWeight:700,cursor:'pointer'}}
                                onClick={()=>navigate('/legal/tasks/new')}>
                                Sửa & Gửi lại
                              </button>
                            )}
                            <button style={{padding:'10px 16px',borderRadius:8,border:'1px solid #DFE1E6',background:'#fff',color:'#344563',fontSize:13,fontWeight:600,cursor:'pointer'}}
                              onClick={handleExportText}>
                              Tải báo cáo
                            </button>
                          </div>

                          {/* Source risks */}
                          {item.sourceRisks?.length > 0 && (
                            <div style={{padding:'0 20px 20px',paddingTop:20,background:'#fff'}}>
                              <p style={{fontSize:11,fontWeight:700,color:'#5E6C84',textTransform:'uppercase'as const,letterSpacing:'.06em',margin:'0 0 12px'}}>Nguồn kiểm tra</p>
                              <div style={{display:'flex',flexDirection:'column',gap:10}}>
                                {item.sourceRisks.map((s:any, si:number) => {
                                  const isHigh = s.riskLevel==='High'
                                  const isMed = s.riskLevel==='Medium'
                                  const sc = isHigh?'#BF2600':isMed?'#974F0C':'#006644'
                                  const sb = isHigh?'#FFEBE6':isMed?'#FFF7E6':'#E3FCEF'
                                  const hitCount = s.hits?.length || 0
                                  return (
                                    <div key={si} style={{borderRadius:10,border:`1px solid ${isHigh?'#FFBDAD':isMed?'#FFE380':'#ABF5D1'}`,overflow:'hidden'}}>
                                      {/* Source header */}
                                      <div style={{padding:'10px 14px',background:sb,display:'flex',alignItems:'center',gap:10}}>
                                        <div style={{flex:1,display:'flex',alignItems:'center',gap:8}}>
                                          <span style={{fontSize:13,fontWeight:700,color:'#172B4D'}}>{s.source}</span>
                                          {s.query && <span style={{fontSize:11,color:'rgba(0,0,0,.4)',background:'rgba(0,0,0,.06)',padding:'2px 7px',borderRadius:10}}>"{s.query}"</span>}
                                        </div>
                                        <div style={{display:'flex',alignItems:'center',gap:6}}>
                                          <span style={{fontSize:11,fontWeight:700,padding:'3px 10px',borderRadius:20,background:'rgba(255,255,255,.7)',color:sc,border:`1px solid ${sc}30`}}>
                                            {s.riskLevel === 'High' ? '⚠ Cao' : s.riskLevel === 'Medium' ? '⚡ Trung bình' : '✓ Thấp'}
                                          </span>
                                          <span style={{fontSize:11,color:'rgba(0,0,0,.4)',fontWeight:600}}>{hitCount} kết quả</span>
                                        </div>
                                      </div>

                                      {/* Hits table */}
                                      {hitCount > 0 && (
                                        <div style={{background:'#fff',overflowX:'auto'as const}}>
                                          <table style={{width:'100%',borderCollapse:'collapse'as const}}>
                                            <thead>
                                              <tr style={{background:'#F4F5F7',borderBottom:'1px solid #EBECF0'}}>
                                                <th style={{padding:'8px 14px',textAlign:'left'as const,fontSize:11,fontWeight:700,color:'#5E6C84',whiteSpace:'nowrap'as const}}>Nhãn hiệu</th>
                                                <th style={{padding:'8px 14px',textAlign:'left'as const,fontSize:11,fontWeight:700,color:'#5E6C84',whiteSpace:'nowrap'as const}}>Chủ sở hữu</th>
                                                <th style={{padding:'8px 14px',textAlign:'left'as const,fontSize:11,fontWeight:700,color:'#5E6C84',whiteSpace:'nowrap'as const}}>Nice</th>
                                                <th style={{padding:'8px 14px',textAlign:'left'as const,fontSize:11,fontWeight:700,color:'#5E6C84',whiteSpace:'nowrap'as const}}>Trạng thái</th>
                                                <th style={{padding:'8px 14px',textAlign:'left'as const,fontSize:11,fontWeight:700,color:'#5E6C84',whiteSpace:'nowrap'as const}}>Quốc gia</th>
                                              </tr>
                                            </thead>
                                            <tbody>
                                              {s.hits.slice(0,5).map((h:any,hi:number) => {
                                                const isActive = h.status==='Active'||h.status==='Live'
                                                return (
                                                  <tr key={hi} style={{borderBottom:'1px solid #F4F5F7'}}>
                                                    <td style={{padding:'10px 14px',fontSize:13,fontWeight:600,color:'#172B4D'}}>
                                                      {Array.isArray(h.brandName)?h.brandName[0]:h.brandName||h.title||'—'}
                                                    </td>
                                                    <td style={{padding:'10px 14px',fontSize:12,color:'#344563',maxWidth:200}}>
                                                      {Array.isArray(h.holder)?h.holder[0]:h.holder||h.developer||'—'}
                                                    </td>
                                                    <td style={{padding:'10px 14px',fontSize:12,color:'#344563',whiteSpace:'nowrap'as const}}>
                                                      {h.niceClasses?.join(', ')||'—'}
                                                    </td>
                                                    <td style={{padding:'10px 14px'}}>
                                                      <span style={{fontSize:11,fontWeight:700,padding:'3px 8px',borderRadius:20,
                                                        background:isActive?'#E3FCEF':'#F4F5F7',
                                                        color:isActive?'#006644':'#5E6C84'
                                                      }}>{h.status||'—'}</span>
                                                    </td>
                                                    <td style={{padding:'10px 14px',fontSize:12,color:'#344563'}}>{h.country||'—'}</td>
                                                  </tr>
                                                )
                                              })}
                                            </tbody>
                                          </table>
                                          {s.hits.length > 5 && (
                                            <div style={{padding:'8px 14px',background:'#F4F5F7',fontSize:11,color:'#97A0AF',textAlign:'center'as const}}>
                                              +{s.hits.length-5} kết quả khác
                                            </div>
                                          )}
                                        </div>
                                      )}

                                      {/* Reasoning */}
                                      {s.reasoning && (
                                        <div style={{padding:'10px 14px',background:'#FAFBFC',borderTop:'1px solid #EBECF0',fontSize:12,color:'#344563',lineHeight:1.6}}>
                                          {s.reasoning}
                                        </div>
                                      )}
                                    </div>
                                  )
                                })}
                              </div>
                            </div>
                          )}

                          {/* Recommendations */}
                          {item.recommendations?.length > 0 && tier !== 'low' && (
                            <div style={{padding:'14px 20px',background:'#F4F5F7'}}>
                              <p style={{fontSize:11,fontWeight:700,color:'#5E6C84',textTransform:'uppercase'as const,letterSpacing:'.06em',margin:'0 0 8px'}}>Khuyến nghị</p>
                              {item.recommendations.map((r:string,ri:number) => (
                                <div key={ri} style={{display:'flex',gap:8,marginBottom:6}}>
                                  <span style={{fontSize:12,color:'#0052CC',fontWeight:700,flexShrink:0}}>→</span>
                                  <span style={{fontSize:13,color:'#172B4D'}}>{r}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <p style={{textAlign:'center'as const,padding:'24px',color:'#97A0AF',fontSize:13}}>
                    {tmJobId ? 'Đang tải kết quả...' : 'Chưa có kết quả kiểm tra.'}
                  </p>
                )}
              </Card>
            </div>
          )}

          {/* REVIEW TAB */}
          {tab==='review' && (
            <Card title={`Lịch sử hoạt động (${events.length})`} testId="event-log-section">
              {events.length>0 ? events.map((ev,i)=>(
                <div key={ev.id||i} style={{display:'flex',alignItems:'flex-start',gap:10,padding:'10px 0',borderBottom:'1px solid #F4F5F7'}}>
                  <div style={{width:8,height:8,borderRadius:'50%',marginTop:4,flexShrink:0,background:ev.event_type==='APPROVE'?'#36B37E':ev.event_type==='REJECT'?'#FF5630':'#97A0AF'}}/>
                  <div style={{flex:1}}>
                    <span style={{fontSize:13,fontWeight:600,color:'#172B4D'}}>{ev.event_type}</span>
                    <span style={{fontSize:12,color:'#97A0AF',marginLeft:8}}>{ev.emp_id||'SYSTEM'}</span>
                    {ev.event_data&&<p style={{fontSize:12,color:'#6B778C',margin:'3px 0 0'}}>{ev.event_data}</p>}
                  </div>
                  <span style={{fontSize:11,color:'#97A0AF',flexShrink:0,whiteSpace:'nowrap' as const}}>{ev.created_at?new Date(ev.created_at).toLocaleString('vi-VN'):'-'}</span>
                </div>
              )) : <p style={{textAlign:'center' as const,padding:'24px',color:'#97A0AF',fontSize:13}}>Chưa có hoạt động.</p>}
            </Card>
          )}
        </div>

        {/* RIGHT SIDEBAR */}
        <div style={{display:'flex',flexDirection:'column',gap:10}}>

          {/* Action card */}
          {tsi?.status!=='COMPLETED' && activeL3 && !(isTrademarkTask && tmResult && tmResult.length > 0 &&
            Math.round(tmResult.reduce((a:number,r:any)=>a+(r.overallConfidence||0),0)/tmResult.length) >= 80
          ) && (
            <div style={{background:'#fff',borderRadius:10,border:'2px solid #0052CC',overflow:'hidden'}}>
              <div style={{background:'#0052CC',padding:'10px 14px',display:'flex',alignItems:'center',gap:6}}>
                <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z"/></svg>
                <span style={{fontSize:12,fontWeight:700,color:'#fff'}}>Hành động</span>
              </div>
              <div style={{padding:12,display:'flex',flexDirection:'column',gap:6}}>
                <button style={{width:'100%',padding:'9px',borderRadius:8,border:'1px solid #DFE1E6',background:'#fff',fontSize:13,fontWeight:600,color:'#344563',cursor:'pointer'}} onClick={()=>setShowUpload(!showUpload)}>
                  Tải tài liệu
                </button>
                <button style={{width:'100%',padding:'9px',borderRadius:8,border:'none',background:'#EAE6FF',fontSize:13,fontWeight:600,color:'#403294',cursor:'pointer'}} disabled={aiChecking||!hasDocs} onClick={handleAiCheck}>
                  {aiChecking?'Đang kiểm tra...':'✦ AI Check'}
                </button>
                {activeL3.status==='REJECTED'
                  ? <button style={{width:'100%',padding:'9px',borderRadius:8,border:'none',background:'#0052CC',fontSize:13,fontWeight:700,color:'#fff',cursor:'pointer'}} disabled={actionLoading} onClick={handleResubmit}>{actionLoading?'Đang gửi...':'Gửi lại'}</button>
                  : <button style={{width:'100%',padding:'9px',borderRadius:8,border:'none',background:'#0052CC',fontSize:13,fontWeight:700,color:'#fff',cursor:'pointer'}} disabled={actionLoading} onClick={handleSubmit}>{actionLoading?'Đang gửi...':'Gửi duyệt'}</button>}
                {(activeL3?.status==='SUBMITTED'||activeL3?.status==='PENDING_REVIEW')&&(
                  <button style={{width:'100%',padding:'9px',borderRadius:8,border:'none',background:'#FFF7E6',fontSize:13,fontWeight:600,color:'#974F0C',cursor:'pointer'}} disabled={notifying} onClick={handleNotify}>{notifying?'Đang gửi...':'Thông báo reviewer'}</button>
                )}
                {isAdmin&&progress.some(l1=>(l1.children||[]).some((l2:any)=>(l2.children||[]).some((l3:any)=>l3.status==='REJECTED')))&&(
                  <button style={{width:'100%',padding:'9px',borderRadius:8,border:'none',background:'#FFEBE6',fontSize:13,fontWeight:600,color:'#BF2600',cursor:'pointer'}} disabled={notifying} onClick={()=>setSendBackModal(true)}>Trả lại người gửi</button>
                )}
              </div>
            </div>
          )}

          {/* Score */}
          <div style={{background:'#fff',borderRadius:10,border:'1px solid rgba(9,30,66,.08)',overflow:'hidden'}}>
            <div style={{padding:'9px 14px',background:'#F4F5F7',borderBottom:'1px solid #EBECF0',fontSize:12,fontWeight:700,color:'#5E6C84',textTransform:'uppercase' as const,letterSpacing:'.05em'}}>Điểm AI</div>
            <div style={{padding:'16px',display:'flex',justifyContent:'center'}}>
              <ScoreRing score={tmResult && tmResult.length > 0
                ? Math.round(tmResult.reduce((a:number,r:any)=>a+(r.overallConfidence||0),0)/tmResult.length)
                : 0} size={100}/>
            </div>
          </div>

          {/* Meta */}
          <div style={{background:'#fff',borderRadius:10,border:'1px solid rgba(9,30,66,.08)',overflow:'hidden'}}>
            <div style={{padding:'9px 14px',background:'#F4F5F7',borderBottom:'1px solid #EBECF0',fontSize:12,fontWeight:700,color:'#5E6C84',textTransform:'uppercase' as const,letterSpacing:'.05em'}}>Chi tiết</div>
            <div style={{padding:'12px 14px'}}>
              {[
                ['Loại kiểm tra', <span style={{fontSize:12,fontWeight:700,padding:'2px 8px',borderRadius:4,background:tMap.bg,color:tMap.color}}>{tMap.label}</span>],
                ['Người tạo', tsi?.assigned_to||tsi?.requested_by||'-'],
                ['Ngày tạo', tsi?.created_at?new Date(tsi.created_at).toLocaleDateString('vi-VN'):'-'],
                ['Số lần chạy AI', String(sources.length>0?1:0)],
              ].map(([k,v])=>(
                <div key={String(k)} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'7px 0',borderBottom:'1px solid #F4F5F7'}}>
                  <span style={{fontSize:12,color:'#97A0AF',fontWeight:500}}>{String(k)}</span>
                  <span style={{fontSize:13,fontWeight:600,color:'#172B4D'}}>{v as any}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Upload panel */}
      {showUpload && (
        <div style={{marginTop:4,background:'#fff',borderRadius:10,border:'1px solid #DFE1E6',padding:'20px',boxShadow:'none'}}>
          <div style={{display:'flex',flexDirection:'column',alignItems:'center',cursor:'pointer',marginBottom:14}} onClick={()=>fileRef.current?.click()}>
            <div style={{width:48,height:48,borderRadius:10,background:'#DEEBFF',display:'flex',alignItems:'center',justifyContent:'center',marginBottom:10}}>
              <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="#0747A6" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"/></svg>
            </div>
            <p style={{fontSize:14,fontWeight:600,color:'#0052CC',margin:0}}>Nhấn để chọn file</p>
            <p style={{fontSize:12,color:'#97A0AF',margin:'4px 0 0'}}>.pdf .docx .xlsx .pptx .png .jpg</p>
          </div>
          <input ref={fileRef} type="file" accept=".pdf,.docx,.xlsx,.pptx,.png,.jpg,.csv" style={{display:'none'}} onChange={handleFileSelect}/>
          {uploadFileName&&<p style={{textAlign:'center' as const,fontSize:13,fontWeight:600,color:'#006644',marginBottom:10}}>Đã chọn: {uploadFileName}</p>}
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:12}}>
            <div><label style={{display:'block',fontSize:11,fontWeight:600,color:'#97A0AF',textTransform:'uppercase' as const,letterSpacing:'.05em',marginBottom:4}}>Link URL</label><input type="text" style={{width:'100%',border:'1px solid #DFE1E6',borderRadius:6,padding:'7px 10px',fontSize:13}} value={uploadLinkUrl} onChange={e=>setUploadLinkUrl(e.target.value)}/></div>
            <div><label style={{display:'block',fontSize:11,fontWeight:600,color:'#97A0AF',textTransform:'uppercase' as const,letterSpacing:'.05em',marginBottom:4}}>Tên file</label><input type="text" style={{width:'100%',border:'1px solid #DFE1E6',borderRadius:6,padding:'7px 10px',fontSize:13}} value={uploadFileName} onChange={e=>setUploadFileName(e.target.value)}/></div>
          </div>
          <div style={{display:'flex',justifyContent:'center',gap:8}}>
            <button style={{padding:'8px 20px',background:'#0052CC',color:'#fff',borderRadius:8,border:'none',fontSize:13,fontWeight:600,cursor:'pointer'}} disabled={actionLoading||!uploadFileName.trim()} onClick={handleUpload}>{actionLoading?'Đang tải...':'Upload'}</button>
            <button style={{padding:'8px 14px',background:'none',border:'none',fontSize:13,color:'#6B778C',cursor:'pointer'}} onClick={()=>{setShowUpload(false);setUploadFileName('');setUploadFileUrl('');setUploadLinkUrl('')}}>Huỷ</button>
          </div>
        </div>
      )}

      {/* Send-back modal */}
      {sendBackModal && (
        <div style={{position:'fixed' as const,inset:0,background:'rgba(9,30,66,.4)',zIndex:50,display:'flex',alignItems:'center',justifyContent:'center'}} onClick={()=>setSendBackModal(false)}>
          <div style={{background:'#fff',borderRadius:12,width:'100%',maxWidth:440,margin:'0 16px'}} onClick={e=>e.stopPropagation()}>
            <div style={{padding:'14px 18px',borderBottom:'1px solid #F4F5F7',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
              <h3 style={{fontSize:15,fontWeight:700,color:'#172B4D',margin:0}}>Trả lại người gửi</h3>
              <button style={{background:'none',border:'none',fontSize:16,color:'#97A0AF',cursor:'pointer'}} onClick={()=>setSendBackModal(false)}>✕</button>
            </div>
            <div style={{padding:'16px 18px',display:'flex',flexDirection:'column',gap:12}}>
              <p style={{fontSize:13,color:'#5E6C84',margin:0}}>{tsi?.tsi_code} — {tsi?.title}</p>
              <div>{(()=>{const r:any[]=[];for(const l1 of progress)for(const l2 of l1.children||[])for(const l3 of l2.children||[])if(l3.status==='REJECTED')r.push(l3);return r.map((l3,i)=><div key={i} style={{display:'flex',alignItems:'center',gap:8,padding:'6px 0',borderBottom:'1px solid #F4F5F7',fontSize:13}}><div style={{width:7,height:7,borderRadius:'50%',background:'#FF5630',flexShrink:0}}/><span style={{flex:1,color:'#172B4D'}}>{l3.tst_name}</span><span style={{fontSize:12,color:'#97A0AF'}}>{l3.comment}</span></div>)})()}</div>
              <textarea style={{width:'100%',border:'1px solid #DFE1E6',borderRadius:8,padding:'9px 12px',fontSize:13,resize:'none' as const}} rows={3} placeholder="Ghi chú thêm..." value={sendBackNote} onChange={e=>setSendBackNote(e.target.value)}/>
              <div style={{display:'flex',justifyContent:'flex-end',gap:8}}>
                <button style={{padding:'7px 14px',background:'none',border:'none',fontSize:13,color:'#6B778C',cursor:'pointer'}} onClick={()=>setSendBackModal(false)}>Huỷ</button>
                <button style={{padding:'7px 16px',background:'#0052CC',color:'#fff',borderRadius:8,border:'none',fontSize:13,fontWeight:700,cursor:'pointer'}} disabled={notifying} onClick={handleSendBack}>{notifying?'Đang gửi...':'Xác nhận gửi'}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/* ── Shared sub-components ── */
function Card({ title, subtitle, testId, action, children }: { title?: string; subtitle?: string; testId?: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div data-testid={testId} style={{ background:'#fff', borderRadius:12, padding:'20px 24px', border:'1px solid rgba(9,30,66,.08)', marginBottom:0 }}>
      {(title || action) && (
        <div className="flex items-center justify-between" style={{ marginBottom:16 }}>
          <div>{title && <h3 style={{ fontSize:14, fontWeight:700, color:'#172B4D', margin:0 }}>{title}</h3>}{subtitle && <p className="mt-0.5" style={{ fontSize:11, color:'var(--color-text-muted)' }}>{subtitle}</p>}</div>
          {action}
        </div>
      )}
      {children}
    </div>
  )
}

