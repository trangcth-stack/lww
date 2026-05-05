import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTasksStore } from '../stores/tasksStore'
import { TYPE_MAP, STATUS_MAP, getEffectiveStatus } from '../constants/taskMaps'
import '../styles/design-system.css'

export function MyTasksPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { tasks: allTasks, fetchTasks } = useTasksStore()
  const [filterType, setFilterType] = useState(searchParams.get('type_l1') || '')
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState(searchParams.get('status') || '')

  useEffect(() => { fetchTasks() }, [fetchTasks])

  let tasks = [...allTasks].sort((a: any, b: any) =>
    new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
  )
  if (search.trim()) {
    const q = search.toLowerCase()
    tasks = tasks.filter((t: any) => t.title?.toLowerCase().includes(q) || t.tsi_code?.toLowerCase().includes(q))
  }
  if (filterStatus) tasks = tasks.filter((t: any) => getEffectiveStatus(t) === filterStatus)
  if (filterType) tasks = tasks.filter((t: any) => (t.tst_l1_name || '').toUpperCase().includes(filterType.toUpperCase()))

  return (
    <div data-testid="my-tasks-page">
      <div style={{background:'#fff',borderRadius:10,border:'1px solid rgba(9,30,66,.1)',overflow:'hidden'}}>

        {/* Toolbar */}
        <div style={{display:'flex',alignItems:'center',gap:8,padding:'10px 16px',borderBottom:'1px solid #EBECF0'}}>
          <span style={{fontSize:16,fontWeight:700,color:'#172B4D',flex:1}}>Danh sách yêu cầu</span>
          <div style={{position:'relative'}}>
            <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="#97A0AF" strokeWidth={2} style={{position:'absolute',left:9,top:'50%',transform:'translateY(-50%)',pointerEvents:'none'}}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"/></svg>
            <input type="text" value={search} onChange={e=>{setSearch(e.target.value)}} placeholder="Tìm kiếm..."
              style={{width:200,paddingLeft:30,paddingRight:10,height:32,border:'1px solid #DFE1E6',borderRadius:6,fontSize:13,color:'#172B4D',background:'#fff',outline:'none'}}/>
          </div>
          <select value={filterStatus} onChange={e=>{setFilterStatus(e.target.value)}}
            style={{height:32,padding:'0 8px',border:'1px solid #DFE1E6',borderRadius:6,fontSize:13,color:'#172B4D',background:'#fff'}}>
            <option value="">Trạng thái</option>
            <option value="PENDING">Đang chờ</option>
            <option value="IN_PROGRESS">Đang xử lý</option>
            <option value="SUBMITTED">Đã gửi</option>
            <option value="APPROVED">Đã duyệt</option>
            <option value="REJECTED">Từ chối</option>
          </select>
          <select value={filterType} onChange={e=>{setFilterType(e.target.value)}}
            style={{height:32,padding:'0 8px',border:'1px solid #DFE1E6',borderRadius:6,fontSize:13,color:'#172B4D',background:'#fff'}}>
            <option value="">Loại</option>
            <option value="COPYRIGHT">Copyright</option>
            <option value="TRADEMARK">Trademark</option>
            <option value="POLICY">Policy</option>
            <option value="CONTRACT">Contract</option>
          </select>
          <span style={{fontSize:12,color:'#97A0AF',whiteSpace:'nowrap' as const}}>{tasks.length} yêu cầu</span>
        </div>

        {/* Table */}
        {(
          <table data-testid="tasks-table" style={{width:'100%',borderCollapse:'collapse'}}>
            <colgroup>
              <col style={{width:4}}/>
              <col style={{width:'34%'}}/>
              <col style={{width:'9%'}}/>
              <col style={{width:'12%'}}/>
              <col style={{width:'14%'}}/>
              <col style={{width:'16%'}}/>
              <col style={{width:'8%'}}/>
              <col style={{width:'7%'}}/>
            </colgroup>
            <thead>
              <tr style={{background:'#F8F9FB',borderBottom:'1px solid #EBECF0'}}>
                <th style={{padding:0,width:4}}/>
                <th style={{fontSize:11,fontWeight:700,color:'#5E6C84',padding:'8px 14px',textAlign:'left',textTransform:'uppercase' as const,letterSpacing:'.05em'}}>Tên yêu cầu</th>
                <th style={{fontSize:11,fontWeight:700,color:'#5E6C84',padding:'8px 14px',textAlign:'left',textTransform:'uppercase' as const,letterSpacing:'.05em',whiteSpace:'nowrap' as const}}>Ngày tạo</th>
                <th style={{fontSize:11,fontWeight:700,color:'#5E6C84',padding:'8px 14px',textAlign:'left',textTransform:'uppercase' as const,letterSpacing:'.05em'}}>Danh mục</th>
                <th style={{fontSize:11,fontWeight:700,color:'#5E6C84',padding:'8px 14px',textAlign:'left',textTransform:'uppercase' as const,letterSpacing:'.05em'}}>Trạng thái</th>
                <th style={{fontSize:11,fontWeight:700,color:'#5E6C84',padding:'8px 14px',textAlign:'left',textTransform:'uppercase' as const,letterSpacing:'.05em'}}>Người tạo</th>
                <th style={{fontSize:11,fontWeight:700,color:'#5E6C84',padding:'8px 14px',textAlign:'left',textTransform:'uppercase' as const,letterSpacing:'.05em',whiteSpace:'nowrap' as const}}>Cập nhật</th>
                <th style={{fontSize:11,fontWeight:700,color:'#5E6C84',padding:'8px 14px',textAlign:'right' as const,textTransform:'uppercase' as const,letterSpacing:'.05em'}}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {tasks.length === 0 ? (
                <tr><td colSpan={8} data-testid="no-tasks">
                  <div style={{textAlign:'center' as const,padding:'40px 20px'}}>
                    <div style={{width:44,height:44,borderRadius:10,background:'#F4F5F7',display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto 10px'}}>
                      <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="#97A0AF" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"/></svg>
                    </div>
                    <p style={{fontSize:14,fontWeight:600,color:'#5E6C84',margin:'0 0 4px'}}>Chưa có yêu cầu</p>
                    <p style={{fontSize:13,color:'#97A0AF',margin:0}}>Tạo yêu cầu mới để bắt đầu</p>
                  </div>
                </td></tr>
              ) : tasks.map(t => {
                const taskId   = t.tsi_id || String(t.id)
                const taskCode = t.tsi_code || t.code || ''
                const taskType = t.tst_l1_name || ''
                const taskStatus = t.status || 'PENDING'
                const creator  = t.submitted_by_name || t.assigned_to_name || t.created_by || t.assigned_to || ''
                const createdStr = t.created_at ? new Date(t.created_at).toLocaleDateString('vi-VN') : '—'
                const updatedStr = t.updated_at ? new Date(t.updated_at).toLocaleDateString('vi-VN') : createdStr

                const isRejected = taskStatus === 'REJECTED'
                const tm = TYPE_MAP[taskType] || {bg:'#F4F5F7',color:'#5E6C84',label: taskType||'Other'}
                const sm = STATUS_MAP[taskStatus] || {bg:'#F4F5F7',color:'#5E6C84',dot:'#97A0AF',label:taskStatus,accent:'#97A0AF'}

                return (
                  <tr key={taskId}
                    style={{borderBottom:'1px solid #F4F5F7',cursor:'pointer',background: isRejected ? '#FFF5F5' : 'transparent',transition:'background .1s'}}
                    onMouseEnter={e=>(e.currentTarget as HTMLElement).style.background = isRejected ? '#FFECEC' : '#F8F9FF'}
                    onMouseLeave={e=>(e.currentTarget as HTMLElement).style.background = isRejected ? '#FFF5F5' : 'transparent'}
                    onClick={()=>navigate(`/legal/tasks/${taskId}`)}>

                    {/* Indicator bar */}
                    <td style={{padding:0,width:4}}>
                      <div style={{width:4,minHeight:54,background:sm.dot}}/>
                    </td>

                    {/* Name */}
                    <td style={{padding:'10px 14px',verticalAlign:'middle'}}>
                      <span style={{fontSize:14,fontWeight: isRejected ? 700 : 600,color: isRejected ? '#BF2600' : '#172B4D',display:'block',whiteSpace:'nowrap' as const,overflow:'hidden',textOverflow:'ellipsis',maxWidth:320,lineHeight:1.35}}>{t.title||'Untitled'}</span>
                      <span style={{fontSize:11,color:'#B0B7C3',fontFamily:'monospace',display:'block',marginTop:2}}>{taskCode}</span>
                    </td>

                    {/* Ngày tạo */}
                    <td style={{padding:'10px 14px',verticalAlign:'middle',fontSize:12,color:'#8993A4',whiteSpace:'nowrap' as const}}>{createdStr}</td>

                    {/* Danh mục */}
                    <td style={{padding:'10px 14px',verticalAlign:'middle'}}>
                      <span style={{fontSize:11,fontWeight:700,padding:'3px 8px',borderRadius:4,background:tm.bg,color:tm.color,whiteSpace:'nowrap' as const}}>{tm.label}</span>
                    </td>

                    {/* Trạng thái */}
                    <td style={{padding:'10px 14px',verticalAlign:'middle'}}>
                      <span style={{display:'inline-flex',alignItems:'center',gap:5,fontSize:12,fontWeight:600,padding:'3px 10px',borderRadius:20,background:sm.bg,color:sm.color,whiteSpace:'nowrap' as const}}>
                        <span style={{width:6,height:6,borderRadius:'50%',background:sm.dot,flexShrink:0}}/>
                        {sm.label}
                      </span>
                    </td>

                    {/* Người tạo */}
                    <td style={{padding:'10px 14px',verticalAlign:'middle'}}>
                      {creator ? (
                        <div style={{display:'flex',alignItems:'center',gap:7,whiteSpace:'nowrap' as const}}>
                          <div style={{width:24,height:24,borderRadius:'50%',background:'#EAE6FF',color:'#5243AA',display:'flex',alignItems:'center',justifyContent:'center',fontSize:10,fontWeight:700,flexShrink:0}}>
                            {creator.charAt(0).toUpperCase()}
                          </div>
                          <span style={{fontSize:13,color:'#344563',overflow:'hidden',textOverflow:'ellipsis',maxWidth:110,whiteSpace:'nowrap' as const}}>{creator}</span>
                        </div>
                      ) : <span style={{fontSize:13,color:'#97A0AF'}}>—</span>}
                    </td>

                    {/* Cập nhật */}
                    <td style={{padding:'10px 14px',verticalAlign:'middle',fontSize:12,color:'#8993A4',whiteSpace:'nowrap' as const}}>{updatedStr}</td>

                    {/* Thao tác */}
                    <td style={{padding:'10px 14px',verticalAlign:'middle',textAlign:'right' as const}}>
                      <button onClick={e=>{e.stopPropagation();navigate(`/legal/tasks/${taskId}`)}}
                        style={{fontSize:12,fontWeight:700,border:'none',padding:'5px 12px',borderRadius:6,cursor:'pointer',whiteSpace:'nowrap' as const,
                          color: isRejected ? '#BF2600' : '#0052CC',
                          background: isRejected ? '#FFEBE6' : '#E8F0FF',
                        }}>
                        {isRejected ? 'Xem lại →' : 'Xem'}
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}

      </div>
    </div>
  )
}
