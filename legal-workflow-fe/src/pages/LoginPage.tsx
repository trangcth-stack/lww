import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../stores/auth.store'
import api from '../services/api'

const CID = '21672960606-1ksk32rpsm8sga0enpt44ul3bhnbhrm5.apps.googleusercontent.com'

const DEVS = [
  { email: 'tiepta@apero.vn', label: 'TiepTA', role: 'Legal Manager', initial: 'T', hue: 142 },
  { email: 'trungnv1@apero.vn', label: 'TrungNV', role: 'COO · Legal Oversight', initial: 'N', hue: 89 },
  { email: 'huonglt@apero.vn', label: 'HuongLT', role: 'Legal Intern', initial: 'H', hue: 52 },
  { email: 'trangph@apero.vn', label: 'TrangPH', role: 'FPS User', initial: 'P', hue: 262 },
  { email: 'hoangdnh@apero.vn', label: 'HoangDNH', role: 'FPS Admin', initial: 'D', hue: 20 },
]

declare global { interface Window { google: any } }

export function LoginPage() {
  const nav = useNavigate()
  const setAuth = useAuthStore((s) => s.setAuth)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [dev, setDev] = useState(false)
  const gRef = useRef<HTMLDivElement>(null)

  const done = (d: any) => {
    const { token, user: u } = d
    const isAdminUser = u.empsec === 'SEC4' || u.role_legal === 'Approver' || u.role_legal === 'Checker'
    setAuth(token, {
      emp_code: u.emp_code, emp_name: u.emp_name,
      role: isAdminUser ? 'ADMIN' : 'PRODUCT_MANAGER',
      empsec: u.empsec, pt_allowed: u.pt_allowed, cdt_allowed: u.cdt_allowed,
      krf_level: u.krf_level, cdt_1: u.cdt_1, role_legal: u.role_legal, google_email: u.google_email,
    })
    nav('/legal/queue')
  }

  useEffect(() => {
    const init = () => {
      if (!window.google || !gRef.current) return
      window.google.accounts.id.initialize({
        client_id: CID,
        callback: async (r: any) => {
          setBusy(true); setErr('')
          try { const res = await api.post('/api/auth/login', { google_token: r.credential }); done(res.data.data) }
          catch (e: any) { setErr(e?.response?.data?.message === 'Employee not found' ? 'Account not registered.' : (e?.response?.data?.message || 'Login failed')) }
          finally { setBusy(false) }
        },
      })
      window.google.accounts.id.renderButton(gRef.current, { theme: 'outline', size: 'large', width: 280, text: 'signin_with', shape: 'pill' })
    }
    if (window.google) init()
    else { const t = setInterval(() => { if (window.google) { clearInterval(t); init() } }, 100); return () => clearInterval(t) }
  }, [])

  const devLogin = async (email: string) => {
    setBusy(true); setErr('')
    try { const r = await api.post('/api/auth/login', { email }); done(r.data.data) }
    catch (e: any) { setErr(e?.response?.data?.message || 'Login failed') }
    finally { setBusy(false) }
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'oklch(0.115 0.012 89)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px 16px',
      fontFamily: 'var(--font-body)',
    }}>
      {/* Subtle warm glow */}
      <div style={{
        position: 'fixed', top: '20%', left: '50%', transform: 'translateX(-50%)',
        width: 600, height: 600,
        background: 'oklch(0.78 0.148 89 / 0.04)',
        borderRadius: '50%',
        filter: 'blur(120px)',
        pointerEvents: 'none',
      }} />

      <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 380 }}>
        {/* Logo + title */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            width: 52, height: 52, borderRadius: 14,
            background: 'oklch(0.78 0.148 89)',
            marginBottom: 16,
          }}>
            <span style={{ fontSize: 24 }}>⚖</span>
          </div>
          <h1 style={{
            fontFamily: 'var(--font-display)',
            fontSize: 28,
            fontWeight: 700,
            color: 'oklch(0.95 0.008 89)',
            letterSpacing: '-0.03em',
            margin: '0 0 6px',
          }}>
            Legal Workflow
          </h1>
          <p style={{ fontSize: 13, color: 'oklch(0.52 0.008 89)', margin: 0 }}>
            Apero Group · Internal tool
          </p>
        </div>

        {/* Card */}
        <div style={{
          background: 'oklch(0.165 0.010 89)',
          border: '1px solid oklch(0.26 0.010 89)',
          borderRadius: 14,
          padding: 24,
          boxShadow: '0 24px 64px oklch(0.08 0.010 89 / 0.60)',
        }}>
          {err && (
            <div style={{
              marginBottom: 16, padding: '10px 14px', borderRadius: 8,
              background: 'oklch(0.54 0.185 25 / 0.12)', border: '1px solid oklch(0.54 0.185 25 / 0.25)',
              fontSize: 13, color: 'oklch(0.72 0.130 25)',
            }}>
              {err}
            </div>
          )}

          <p style={{ fontSize: 11, color: 'oklch(0.46 0.008 89)', letterSpacing: '0.09em', textTransform: 'uppercase', textAlign: 'center', margin: '0 0 14px', fontWeight: 600 }}>
            Sign in with Google
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', minHeight: 44 }}>
            <div ref={gRef} />
          </div>

          {busy && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 12 }}>
              <div style={{
                width: 14, height: 14, borderRadius: '50%',
                border: '2px solid oklch(0.78 0.148 89 / 0.3)',
                borderTopColor: 'oklch(0.78 0.148 89)',
                animation: 'lspin 0.8s linear infinite',
              }} />
              <span style={{ fontSize: 12, color: 'oklch(0.52 0.008 89)' }}>Authenticating…</span>
            </div>
          )}
          <style>{`@keyframes lspin { to { transform: rotate(360deg); } }`}</style>

          {/* Dev mode divider */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '20px 0 0' }}>
            <div style={{ flex: 1, height: 1, background: 'oklch(0.26 0.010 89)' }} />
            <button
              onClick={() => setDev(!dev)}
              style={{
                fontSize: 10, color: 'oklch(0.42 0.008 89)', background: 'none', border: 'none',
                cursor: 'pointer', letterSpacing: '0.10em', textTransform: 'uppercase', fontFamily: 'var(--font-mono)',
                padding: '2px 8px', borderRadius: 4, transition: 'color 0.1s',
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = 'oklch(0.62 0.008 89)' }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = 'oklch(0.42 0.008 89)' }}
            >
              {dev ? '▾' : '▸'} Dev Mode
            </button>
            <div style={{ flex: 1, height: 1, background: 'oklch(0.26 0.010 89)' }} />
          </div>

          {dev && (
            <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {DEVS.map((u) => (
                <button
                  key={u.email}
                  onClick={() => devLogin(u.email)}
                  disabled={busy}
                  data-testid={`login-${u.email.split('@')[0]}`}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px',
                    borderRadius: 9, background: 'oklch(0.20 0.010 89)', border: '1px solid oklch(0.28 0.010 89)',
                    cursor: busy ? 'not-allowed' : 'pointer', opacity: busy ? 0.5 : 1,
                    transition: 'background 0.1s, border-color 0.1s', textAlign: 'left',
                    gridColumn: u.email === 'hoangdnh@apero.vn' ? 'span 2' : undefined,
                  }}
                  onMouseEnter={(e) => { if (!busy) { (e.currentTarget as HTMLElement).style.background = 'oklch(0.24 0.010 89)'; (e.currentTarget as HTMLElement).style.borderColor = `oklch(0.78 0.148 89 / 0.4)` } }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'oklch(0.20 0.010 89)'; (e.currentTarget as HTMLElement).style.borderColor = 'oklch(0.28 0.010 89)' }}
                >
                  <div style={{
                    width: 32, height: 32, borderRadius: 8, flexShrink: 0,
                    background: `oklch(0.68 0.12 ${u.hue})`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14,
                    color: 'oklch(0.98 0.004 89)',
                  }}>
                    {u.initial}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 600, color: 'oklch(0.88 0.008 89)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {u.label}
                    </div>
                    <div style={{ fontSize: 10.5, color: 'oklch(0.50 0.008 89)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {u.role}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <p style={{ textAlign: 'center', fontSize: 10, color: 'oklch(0.34 0.008 89)', marginTop: 20, letterSpacing: '0.04em' }}>
          Legal Workflow v2.4 · Apero Group
        </p>
      </div>
    </div>
  )
}
