import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useHeader } from '../components/layout/AppLayout'
import { LoadingSpinner } from '../components/ui/LoadingSpinner'
import { useTasksStore } from '../stores/tasksStore'
import { getTypeInfo, getEffectiveStatus } from '../constants/taskMaps'
import '../styles/design-system.css'

export function DashboardPage() {
  const navigate = useNavigate()
  const { setHeader } = useHeader()
  const { tasks: allTasks, fetchTasks, isLoading } = useTasksStore()
  const [search, setSearch] = useState('')
  const [statusFilter] = useState('all')
  const [typeFilter] = useState('all')

  useEffect(() => {
    setHeader('Tổng quan', undefined,
      <button onClick={() => navigate('/legal/tasks/new')}
        style={{ gap:6, background:'#0052CC', borderRadius:3, height:32, padding:'0 14px', fontSize:13, fontWeight:600, display:'inline-flex', alignItems:'center', color:'#fff', border:'none', cursor:'pointer', boxShadow:'none' }}>
        <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
        <span>Thêm yêu cầu mới</span>
      </button>
    )
  }, [setHeader, navigate])

  useEffect(() => { fetchTasks() }, [fetchTasks])

  useEffect(() => {
    const onFocus = () => fetchTasks()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [fetchTasks])

  useEffect(() => {
    const interval = setInterval(() => {
      useTasksStore.getState().invalidate()
      useTasksStore.getState().fetchTasks()
    }, 60000)
    return () => clearInterval(interval)
  }, [])

  if (isLoading && allTasks.length === 0) return <LoadingSpinner label="Đang tải..." testId="dashboard-page" />

  const APPROVED_STATUSES = ['APPROVED','COMPLETED','approved','completed']
  const sortedTasks = [...allTasks].sort((a: any, b: any) =>
    new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
  )
  const approvedCount    = sortedTasks.filter((t:any) => APPROVED_STATUSES.includes(getEffectiveStatus(t))).length
  const pendingCount     = sortedTasks.filter((t:any) => getEffectiveStatus(t) === 'PENDING').length
  const inProgressCount  = sortedTasks.filter((t:any) => getEffectiveStatus(t) === 'IN_PROGRESS').length
  const rejectedCount    = sortedTasks.filter((t:any) => getEffectiveStatus(t) === 'REJECTED').length

  let tasks = sortedTasks
  if (search.trim()) { const q = search.toLowerCase(); tasks = tasks.filter((t: any) => t.title?.toLowerCase().includes(q) || t.tsi_code?.toLowerCase().includes(q)) }
  if (statusFilter !== 'all') tasks = tasks.filter((t: any) => getEffectiveStatus(t) === statusFilter)
  if (typeFilter !== 'all') tasks = tasks.filter((t: any) => (t.tst_l1_name || '') === typeFilter)

  const boardTasks = (status: string) => {
    let t = status === 'APPROVED'
      ? sortedTasks.filter((t: any) => APPROVED_STATUSES.includes(getEffectiveStatus(t)))
      : sortedTasks.filter((t: any) => getEffectiveStatus(t) === status)
    if (search.trim()) { const q = search.toLowerCase(); t = t.filter((x: any) => x.title?.toLowerCase().includes(q) || x.tsi_code?.toLowerCase().includes(q)) }
    if (typeFilter !== 'all') t = t.filter((x: any) => (x.tst_l1_name || '') === typeFilter)
    return t
  }

  const COLS = [
    { key:'PENDING',     label:'Chờ xử lý',    dot:'#FFAB00', hdrBg:'#FFF7E6', bodyBg:'#FFFDF5', hdrColor:'#974F0C', countBg:'#FFE380', cardAccent:'#FFAB00' },
    { key:'IN_PROGRESS', label:'Đang xử lý',   dot:'#0065FF', hdrBg:'#E8F0FF', bodyBg:'#F5F8FF', hdrColor:'#0052CC', countBg:'#B3D4FF', cardAccent:'#0065FF' },
    { key:'SUBMITTED',   label:'Đã gửi duyệt', dot:'#6554C0', hdrBg:'#EAE6FF', bodyBg:'#F8F7FF', hdrColor:'#403294', countBg:'#C0B6F2', cardAccent:'#6554C0' },
    { key:'APPROVED',    label:'Đã duyệt',     dot:'#36B37E', hdrBg:'#E3FCEF', bodyBg:'#F5FFF9', hdrColor:'#006644', countBg:'#ABF5D1', cardAccent:'#36B37E' },
  ]

  const statList = [
    { label:'Chờ xử lý',  value: pendingCount,         accent:'#FFAB00', iconBg:'#FFF7E6', textColor:'#974F0C',  trendBg:'#FFF0B3', trendColor:'#974F0C', trend:'+mới', icon:'M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z' },
    { label:'Đang xử lý', value: inProgressCount,      accent:'#0065FF', iconBg:'#E8F0FF', textColor:'#0052CC', trendBg:'#DEEBFF', trendColor:'#0052CC', trend:'hôm nay', icon:'M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99' },
    { label:'Đã duyệt',   value: approvedCount,        accent:'#36B37E', iconBg:'#E3FCEF', textColor:'#006644', trendBg:'#E3FCEF', trendColor:'#006644', trend:'↑89%', icon:'M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
    { label:'Từ chối',    value: rejectedCount,        accent:'#FF5630', iconBg:'#FFEBE6', textColor:'#BF2600', trendBg:'#FFEBE6', trendColor:'#BF2600', trend:'cần xem', icon:'M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
  ]

  return (
    <div data-testid="dashboard-page" style={{ display:'flex', flexDirection:'column', gap:16 }}>

      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12 }}>
        {statList.map(c => (
          <div key={c.label} style={{ background:'#fff', borderRadius:12, padding:'18px 20px', border:'1px solid rgba(9,30,66,.08)', borderTop:`3px solid ${c.accent}`, display:'flex', flexDirection:'column', gap:12 }}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
              <div style={{ width:38, height:38, borderRadius:12, background:c.iconBg, display:'flex', alignItems:'center', justifyContent:'center' }}>
                <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke={c.accent} strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d={c.icon} /></svg>
              </div>
              <span style={{ fontSize:12, fontWeight:600, padding:'2px 8px', borderRadius:10, background:c.trendBg, color:c.trendColor }}>{c.trend}</span>
            </div>
            <div>
              <p style={{ fontSize:36, fontWeight:800, color:'#172B4D', margin:'0 0 2px', lineHeight:1, letterSpacing:'-1px' }}>{c.value}</p>
              <p style={{ fontSize:13, color:'#6B778C', fontWeight:500, margin:0 }}>{c.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display:'flex', alignItems:'center', gap:8 }}>
        <div style={{ position:'relative' }}>
          <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="#97A0AF" strokeWidth={2} style={{ position:'absolute', left:10, top:'50%', transform:'translateY(-50%)', pointerEvents:'none' }}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" /></svg>
          <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Tìm kiếm yêu cầu..."
            style={{ width:240, paddingLeft:34, paddingRight:12, height:36, border:'1px solid #DFE1E6', borderRadius:8, fontSize:14, color:'#172B4D', background:'#fff', outline:'none' }} />
        </div>
        <div style={{ marginLeft:'auto', display:'flex', background:'#fff', border:'1px solid #DFE1E6', borderRadius:8, overflow:'hidden' }}>
          <button style={{ padding:'0 12px', height:36, display:'flex', alignItems:'center', gap:5, fontSize:13, fontWeight:600, color:'#fff', background:'#0052CC', border:'none', cursor:'pointer' }}>
            <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
            Board
          </button>
          <button style={{ padding:'0 12px', height:36, display:'flex', alignItems:'center', gap:5, fontSize:13, fontWeight:600, color:'#6B778C', background:'transparent', border:'none', cursor:'pointer' }}>
            <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 12h16.5M3.75 6.75h16.5M3.75 17.25h16.5"/></svg>
            List
          </button>
        </div>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,minmax(0,1fr))', gap:10, alignItems:'start' }}>
        {COLS.map(col => {
          const colTasks = boardTasks(col.key)
          return (
            <div key={col.key} style={{ borderRadius:12, overflow:'hidden' }}>
              <div style={{ padding:'10px 14px', background:col.hdrBg, borderRadius:'12px 12px 0 0', display:'flex', alignItems:'center', gap:8 }}>
                <div style={{ width:10, height:10, borderRadius:3, background:col.dot, flexShrink:0 }} />
                <span style={{ fontSize:12, fontWeight:700, color:col.hdrColor, textTransform:'uppercase' as const, letterSpacing:'0.07em', flex:1 }}>{col.label}</span>
                <span style={{ fontSize:12, fontWeight:700, color:col.hdrColor, background:col.countBg, borderRadius:20, padding:'2px 8px' }}>{colTasks.length}</span>
              </div>
              <div style={{ background:col.bodyBg, padding:'8px', borderRadius:'0 0 12px 12px', display:'flex', flexDirection:'column', gap:7, minHeight:100 }}>
                {colTasks.length === 0 && (
                  <div style={{ textAlign:'center' as const, padding:'24px 8px', color:col.hdrColor + '60', fontSize:12 }}>
                    Không có yêu cầu
                  </div>
                )}
                {colTasks.map((t: any) => {
                  const ts = getTypeInfo(t)
                  const person = t.assigned_to || t.created_by || ''
                  return (
                    <div key={t.tsi_id} onClick={() => navigate('/legal/tasks/' + t.tsi_id)}
                      style={{ background:'#fff', borderRadius:10, border:'1px solid rgba(9,30,66,.08)', borderLeft:`3px solid ${col.cardAccent}`, padding:'12px', cursor:'pointer', transition:'all .12s' }}
                      onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.boxShadow='0 4px 12px rgba(9,30,66,.15)'; el.style.transform='translateY(-1px)' }}
                      onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.boxShadow='none'; el.style.transform='none' }}>
                      <p style={{ fontSize:14, fontWeight:500, color:'#172B4D', margin:'0 0 10px', lineHeight:1.45 }}>{t.title}</p>
                      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:10 }}>
                        <span style={{ fontSize:12, color:'#97A0AF', fontFamily:'monospace' }}>{t.tsi_code}</span>
                        <span style={{ fontSize:12, color:'#97A0AF' }}>{t.created_at ? new Date(t.created_at).toLocaleDateString('vi-VN') : '—'}</span>
                      </div>
                      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', paddingTop:8, borderTop:'1px solid #F4F5F7' }}>
                        <span style={{ fontSize:12, fontWeight:700, padding:'3px 8px', borderRadius:6, background:ts.bg, color:ts.color, display:'inline-flex', alignItems:'center', gap:5 }}>
                          <span style={{ fontSize:10, fontWeight:800, letterSpacing:'.02em' }}>{ts.icon}</span>
                          {ts.label}
                        </span>
                        {person && (
                          <div style={{ width:24, height:24, borderRadius:'50%', background:ts.bg, color:ts.color, display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, fontWeight:700, border:'2px solid #fff', boxShadow:'0 0 0 1px #DFE1E6' }}>
                            {person.charAt(0).toUpperCase()}
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
