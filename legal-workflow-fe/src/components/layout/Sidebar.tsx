import { Link, useLocation } from 'react-router-dom'
import { useAuthStore } from '../../stores/auth.store'

const mainNav = [
  { to: '/legal', label: 'Trang chủ', exact: true, d: 'M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25' },
  { to: '/legal/tasks/new', label: 'Tạo order', exact: true, d: 'M12 4.5v15m7.5-7.5h-15' },
  { to: '/legal/tasks', label: 'Danh sách', exact: true, d: 'M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 010 3.75H5.625a1.875 1.875 0 010-3.75z' },
]

const adminNav = [
  { to: '/legal/reports/sla', label: 'Báo cáo', exact: false, d: 'M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z' },
  { to: '/legal/reports/workload', label: 'Khối lượng', exact: false, d: 'M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z' },
]

function NavRow({ to, label, d, active }: { to: string; label: string; d: string; active: boolean }) {
  return (
    <Link to={to} data-testid={`menu-${label.toLowerCase().replace(/\s+/g, '-')}`}
      style={{ display:'flex', alignItems:'center', gap:8, padding:'6px 10px', margin:'0 6px 1px', borderRadius:6, fontSize:14, fontWeight: active ? 600 : 400, color: active ? '#5243AA' : '#344563', background: active ? '#EAE6FF' : 'transparent', textDecoration:'none', transition:'background .12s', position:'relative' }}>
      {active && <div style={{ position:'absolute', left:-6, top:'50%', transform:'translateY(-50%)', width:3, height:16, borderRadius:'0 3px 3px 0', background:'#5243AA' }} />}
      <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={active ? 2 : 1.5} style={{ color: active ? '#5243AA' : '#6B778C', flexShrink:0 }}>
        <path strokeLinecap="round" strokeLinejoin="round" d={d} />
      </svg>
      <span style={{ flex:1, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{label}</span>
    </Link>
  )
}

export function Sidebar() {
  const loc = useLocation()
  const { user, clearAuth } = useAuthStore()
  const isAdmin = user?.empsec === 'SEC4' || user?.role === 'ADMIN'
  const name = user?.emp_name || 'User'
  const role = user?.role_legal || 'User'
  const isActive = (to: string, exact?: boolean) => exact ? loc.pathname === to : loc.pathname.startsWith(to)

  return (
    <aside data-testid="sidebar" style={{ width:240, height:'100vh', background:'#FFFFFF', borderRight:'1px solid #EBECF0', display:'flex', flexDirection:'column', flexShrink:0, position:'sticky', top:0 }}>
      <div style={{ padding:'12px 14px 10px', borderBottom:'1px solid #F4F5F7' }}>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <div style={{ width:32, height:32, borderRadius:8, background:'#5243AA', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
            <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v17.25m0 0c-1.472 0-2.882.265-4.185.75M12 20.25c1.472 0 2.882.265 4.185.75M18.75 4.97A48.416 48.416 0 0012 4.5c-2.291 0-4.545.16-6.75.47m13.5 0c1.01.143 2.01.317 3 .52m-3-.52l2.62 10.726c.122.499-.106 1.028-.589 1.202a5.988 5.988 0 01-2.031.352 5.988 5.988 0 01-2.031-.352c-.483-.174-.711-.703-.59-1.202L18.75 4.971zm-16.5.52c.99-.203 1.99-.377 3-.52m0 0l2.62 10.726c.122.499-.106 1.028-.589 1.202a5.989 5.989 0 01-2.031.352 5.989 5.989 0 01-2.031-.352c-.483-.174-.711-.703-.59-1.202L5.25 4.971z" />
            </svg>
          </div>
          <div>
            <p style={{ fontSize:15, fontWeight:800, color:'#172B4D', lineHeight:1.2, margin:0 }}>Super Legal</p>
            <p style={{ fontSize:12, color:'#97A0AF', lineHeight:1.4, margin:0 }}>Apero Technologies Group</p>
          </div>
        </div>
      </div>

      <nav style={{ flex:1, overflowY:'auto', padding:'10px 0' }}>
        <p style={{ fontSize:11, fontWeight:700, color:'#97A0AF', letterSpacing:'0.08em', textTransform:'uppercase', padding:'0 16px', marginBottom:4 }}>Chính</p>
        {mainNav.map(n => <NavRow key={n.to} {...n} active={isActive(n.to, n.exact)} />)}
        {isAdmin && <>
          <p style={{ fontSize:11, fontWeight:700, color:'#97A0AF', letterSpacing:'0.08em', textTransform:'uppercase', padding:'0 16px', marginTop:16, marginBottom:4 }}>Quản trị</p>
          {adminNav.map(n => <NavRow key={n.to} {...n} active={isActive(n.to, n.exact)} />)}
        </>}
      </nav>

      <div style={{ borderTop:'1px solid #F4F5F7', padding:'8px 10px' }}>
        <div style={{ display:'flex', alignItems:'center', gap:8, padding:'6px 8px', borderRadius:6 }}>
          <div style={{ width:28, height:28, borderRadius:'50%', background:'#EAE6FF', color:'#5243AA', display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:700, flexShrink:0 }}>
            {name.charAt(0)}
          </div>
          <div style={{ flex:1, minWidth:0 }}>
            <p style={{ fontSize:13, fontWeight:600, color:'#172B4D', margin:0, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{name}</p>
            <p style={{ fontSize:12, color:'#97A0AF', margin:0 }}>{role}</p>
          </div>
          <button onClick={() => { clearAuth(); window.location.href = '/login' }} data-testid="btn-switch-user" title="Đăng xuất"
            style={{ width:26, height:26, borderRadius:4, display:'flex', alignItems:'center', justifyContent:'center', color:'#97A0AF', background:'transparent', border:'none', cursor:'pointer' }}>
            <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
            </svg>
          </button>
        </div>
      </div>
    </aside>
  )
}

const menuItems = [...mainNav, ...adminNav]
export { menuItems }
