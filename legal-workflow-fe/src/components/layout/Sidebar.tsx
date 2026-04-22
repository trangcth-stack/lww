import React from 'react'
import { NavLink } from 'react-router-dom'
import { useAuthStore } from '../../stores/auth.store'

const WORK_ITEMS = [
  { path: '/legal/queue', label: 'NOWA200 Queue', icon: '📋', managerOnly: false },
  { path: '/legal/manager-triage', label: 'Manager Triage', icon: '🎯', managerOnly: true },
  { path: '/legal/daily-review', label: 'Daily Review', icon: '📅', managerOnly: true },
  { path: '/legal/weekly-report', label: 'Weekly Report', icon: '📊', managerOnly: false },
]

const STRATEGIC_ITEMS = [
  { path: '/legal/voi-tong', label: 'Voi Tổng', icon: '🐘', managerOnly: true },
  { path: '/legal/config/assignment-rules', label: 'Assignment Rules', icon: '⚙️', managerOnly: true },
]

const sectionLabel: React.CSSProperties = {
  fontSize: 10,
  fontWeight: 600,
  letterSpacing: '0.10em',
  textTransform: 'uppercase',
  color: 'var(--text-3)',
  fontFamily: 'var(--font-mono)',
  padding: '12px 10px 4px',
  margin: 0,
  display: 'block',
}

function NavItem({ path, label, icon }: { path: string; label: string; icon: string }) {
  return (
    <li>
      <NavLink
        to={path}
        data-testid={`menu-${label.toLowerCase().replace(/\s+/g, '-')}`}
        style={({ isActive }) => ({
          display: 'flex',
          alignItems: 'center',
          gap: 9,
          padding: '7px 10px',
          borderRadius: 7,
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
          if (!el.getAttribute('aria-current')) el.style.background = 'var(--s2)'
        }}
        onMouseLeave={(e) => {
          const el = e.currentTarget
          if (!el.getAttribute('aria-current')) el.style.background = 'transparent'
        }}
      >
        <span style={{ fontSize: 15, width: 20, textAlign: 'center', flexShrink: 0, lineHeight: 1 }}>{icon}</span>
        <span>{label}</span>
      </NavLink>
    </li>
  )
}

export function Sidebar() {
  const { user, clearAuth } = useAuthStore()
  const empsec = user?.empsec || 'SEC1'
  const isLegalManager = user?.role_legal === 'LEGAL_MANAGER' || user?.role_legal === 'Approver'
  const displayName = user?.emp_name || 'User'
  const roleLabel = user?.role_legal || 'User'
  const initial = displayName.charAt(0).toUpperCase()

  const visibleWork = WORK_ITEMS.filter((i) => !i.managerOnly || isLegalManager)
  const visibleStrategic = STRATEGIC_ITEMS.filter((i) => !i.managerOnly || isLegalManager)

  return (
    <aside
      data-testid="sidebar"
      style={{
        width: 224,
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
      <div style={{ padding: '20px 20px 16px', borderBottom: '1px solid var(--border)' }}>
        <div style={{
          fontFamily: 'var(--font-display)',
          fontWeight: 700,
          fontSize: 15,
          color: 'var(--text-0)',
          letterSpacing: '-0.02em',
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
      <nav style={{ flex: 1, padding: '4px 10px', overflowY: 'auto' }}>
        {/* WORK section */}
        <span style={sectionLabel}>Work</span>
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
          {visibleWork.map((item) => <NavItem key={item.path} {...item} />)}
        </ul>

        {/* STRATEGIC section — only shown if manager has access to any item */}
        {visibleStrategic.length > 0 && (
          <>
            <span style={sectionLabel}>Strategic</span>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
              {visibleStrategic.map((item) => <NavItem key={item.path} {...item} />)}
            </ul>
          </>
        )}
      </nav>

      {/* User footer */}
      <div style={{ padding: '12px 14px', borderTop: '1px solid var(--border)' }}>
        {user && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 8 }}>
            <div style={{
              width: 30, height: 30, borderRadius: '50%',
              background: 'var(--brand-muted)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 13,
              color: 'var(--brand)', flexShrink: 0,
            }}>
              {initial}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-0)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {displayName}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-3)', fontFamily: 'var(--font-mono)', letterSpacing: '0.02em' }}>
                {empsec} · {roleLabel}
              </div>
            </div>
          </div>
        )}
        <button
          data-testid="btn-switch-user"
          onClick={() => { clearAuth(); window.location.href = '/login' }}
          style={{
            width: '100%', textAlign: 'left', padding: '5px 8px', borderRadius: 5,
            fontSize: 12, color: 'var(--text-2)', background: 'transparent',
            border: 'none', cursor: 'pointer', fontFamily: 'var(--font-body)', transition: 'background 0.12s',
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

const menuItems = [...WORK_ITEMS, ...STRATEGIC_ITEMS]
export { menuItems }
