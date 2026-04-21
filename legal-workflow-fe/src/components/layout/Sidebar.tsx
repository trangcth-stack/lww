import { NavLink } from 'react-router-dom'
import { useAuthStore } from '../../stores/auth.store'

const commonMenuItems = [
  { path: '/legal/queue', label: 'NOWA200 Queue', abbr: 'Q' },
  { path: '/legal/weekly-report', label: 'Weekly Report', abbr: 'WR' },
]

const lf410ManagerItems = [
  { path: '/legal/daily-review', label: 'Daily Review', abbr: 'DR' },
  { path: '/legal/voi-tong', label: 'Voi Tổng', abbr: 'VT' },
  { path: '/legal/config/assignment-rules', label: 'Assignment Rules', abbr: 'AR' },
]

export function Sidebar() {
  const { user, clearAuth } = useAuthStore()
  const empsec = user?.empsec || 'SEC1'
  const isLegalManager = user?.role_legal === 'LEGAL_MANAGER' || user?.role_legal === 'Approver'
  const displayName = user?.emp_name || 'User'
  const roleLabel = user?.role_legal || 'User'
  const initial = displayName.charAt(0).toUpperCase()

  const navItems = [...commonMenuItems, ...(isLegalManager ? lf410ManagerItems : [])]

  return (
    <aside
      data-testid="sidebar"
      style={{
        width: 220,
        background: 'var(--s0)',
        borderRight: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        position: 'sticky',
        top: 0,
        flexShrink: 0,
      }}
    >
      {/* Brand */}
      <div style={{
        padding: '20px 20px 16px',
        borderBottom: '1px solid var(--border)',
      }}>
        <div style={{
          fontFamily: 'var(--font-display)',
          fontWeight: 600,
          fontSize: 15,
          color: 'var(--text-0)',
          letterSpacing: '-0.01em',
        }}>
          Legal Workflow
        </div>
        <div style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 10,
          color: 'var(--text-3)',
          marginTop: 2,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
        }}>
          Apero · LWW
        </div>
      </div>

      {/* Navigation */}
      <nav style={{ flex: 1, padding: '10px 10px', overflowY: 'auto' }}>
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
          {navItems.map((item) => (
            <li key={item.path}>
              <NavLink
                to={item.path}
                data-testid={`menu-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                style={({ isActive }) => ({
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '7px 10px',
                  borderRadius: 6,
                  textDecoration: 'none',
                  fontSize: 13.5,
                  fontWeight: isActive ? 600 : 400,
                  fontFamily: 'var(--font-body)',
                  color: isActive ? 'var(--brand)' : 'var(--text-1)',
                  background: isActive ? 'var(--brand-muted)' : 'transparent',
                  transition: 'background 0.12s, color 0.12s',
                })}
                onMouseEnter={(e) => {
                  const el = e.currentTarget
                  if (!el.getAttribute('aria-current')) {
                    el.style.background = 'var(--s2)'
                  }
                }}
                onMouseLeave={(e) => {
                  const el = e.currentTarget
                  if (!el.getAttribute('aria-current')) {
                    el.style.background = 'transparent'
                  }
                }}
              >
                <span style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 10,
                  fontWeight: 500,
                  color: 'var(--text-3)',
                  letterSpacing: '0.04em',
                  width: 20,
                  textAlign: 'center',
                  flexShrink: 0,
                }}>
                  {item.abbr}
                </span>
                <span>{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* User footer */}
      <div style={{
        padding: '12px 14px',
        borderTop: '1px solid var(--border)',
      }}>
        {user && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 8 }}>
            {/* Avatar */}
            <div style={{
              width: 30,
              height: 30,
              borderRadius: '50%',
              background: 'var(--brand-muted)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: 'var(--font-display)',
              fontWeight: 600,
              fontSize: 13,
              color: 'var(--brand)',
              flexShrink: 0,
            }}>
              {initial}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{
                fontSize: 13,
                fontWeight: 500,
                color: 'var(--text-0)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}>
                {displayName}
              </div>
              <div style={{
                fontSize: 11,
                color: 'var(--text-3)',
                fontFamily: 'var(--font-mono)',
                letterSpacing: '0.02em',
              }}>
                {empsec} · {roleLabel}
              </div>
            </div>
          </div>
        )}
        <button
          data-testid="btn-switch-user"
          onClick={() => { clearAuth(); window.location.href = '/login' }}
          style={{
            width: '100%',
            textAlign: 'left',
            padding: '5px 8px',
            borderRadius: 5,
            fontSize: 12,
            color: 'var(--text-2)',
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            fontFamily: 'var(--font-body)',
            transition: 'background 0.12s',
          }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'var(--s2)' }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'transparent' }}
        >
          Đăng xuất
        </button>
      </div>
    </aside>
  )
}

const menuItems = [...commonMenuItems, ...lf410ManagerItems]
export { menuItems }
