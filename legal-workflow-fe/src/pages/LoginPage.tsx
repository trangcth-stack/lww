import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../stores/auth.store'
import api from '../services/api'

const CID = '21672960606-1ksk32rpsm8sga0enpt44ul3bhnbhrm5.apps.googleusercontent.com'

const DEVS = [
  { email: 'trangph@apero.vn', label: 'TrangPH', sec: 'SEC1', desc: 'User - MyPT - MyCDT' },
  { email: 'oainv@apero.vn', label: 'OaiNV', sec: 'SEC2', desc: 'Trainer - AllPT - CDTParent' },
  { email: 'giangpnt@apero.vn', label: 'GiangPNT', sec: 'SEC3', desc: 'Manager - AllPT - MyCDT' },
  { email: 'hoangdnh@apero.vn', label: 'HoangDNH', sec: 'SEC4', desc: 'Admin - AllPT - AllCDT' },
]

const SEC_COLORS: Record<string, string> = { SEC1: 'bg-blue-500', SEC2: 'bg-amber-500', SEC3: 'bg-violet-500', SEC4: 'bg-emerald-500' }

declare global { interface Window { google: any } }

export function LoginPage() {
  const nav = useNavigate()
  const setAuth = useAuthStore((s) => s.setAuth)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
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
    nav('/legal')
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
      window.google.accounts.id.renderButton(gRef.current, { theme: 'outline', size: 'large', width: 320, text: 'signin_with', shape: 'pill' })
    }
    if (window.google) init()
    else { const t = setInterval(() => { if (window.google) { clearInterval(t); init() } }, 100); return () => clearInterval(t) }
  }, [])

  // Offline dev user data — used when backend is unreachable
  const OFFLINE_USERS: Record<string, any> = {
    'trangph@apero.vn': { token: 'dev-offline-token-trangph', user: { emp_code: 'F.00001', emp_name: 'TrangPH', google_email: 'trangph@apero.vn', empsec: 'SEC1', pt_allowed: 'MyPT', cdt_allowed: 'MyCDT', krf_level: 1, cdt_1: 'AST', role_legal: 'User' } },
    'oainv@apero.vn': { token: 'dev-offline-token-oainv', user: { emp_code: 'F.00002', emp_name: 'OaiNV', google_email: 'oainv@apero.vn', empsec: 'SEC2', pt_allowed: 'AllPT', cdt_allowed: 'CDTParent', krf_level: 3, cdt_1: 'AST', role_legal: 'Trainer' } },
    'giangpnt@apero.vn': { token: 'dev-offline-token-giangpnt', user: { emp_code: 'F.00003', emp_name: 'GiangPNT', google_email: 'giangpnt@apero.vn', empsec: 'SEC3', pt_allowed: 'AllPT', cdt_allowed: 'MyCDT', krf_level: 5, cdt_1: 'AST', role_legal: 'Approver' } },
    'hoangdnh@apero.vn': { token: 'dev-offline-token-hoangdnh', user: { emp_code: 'F.00041', emp_name: 'HoangDNH', google_email: 'hoangdnh@apero.vn', empsec: 'SEC4', pt_allowed: 'AllPT', cdt_allowed: 'AllCDT', krf_level: 7, cdt_1: 'AST', role_legal: 'User' } },
  }

  const devLogin = async (email: string) => {
    setBusy(true); setErr('')
    try {
      const r = await api.post('/api/auth/login', { email })
      done(r.data.data)
    } catch (e: any) {
      // Backend unreachable — use offline fallback
      const offline = OFFLINE_USERS[email]
      if (offline) {
        console.warn('[DEV LOGIN] Backend unreachable, using offline mode for:', email)
        done(offline)
      } else {
        setErr(e?.response?.data?.message || e?.message || 'Login failed')
      }
    }
    finally { setBusy(false) }
  }

  return (
    <div style={{minHeight:'100vh', display:'flex', background:'#F4F5F7'}}>
      <div style={{display:'flex', width:'100%', minHeight:'100vh'}}>

        {/* Left panel */}
        <div style={{width:'44%', flexShrink:0, background:'#FDF3DC', display:'flex', alignItems:'center', justifyContent:'center', padding:'56px 48px', position:'relative', overflow:'hidden', minHeight:'100vh'}}>

          {/* Dot grid pattern */}
          <svg style={{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none'}} viewBox="0 0 400 700" fill="none" preserveAspectRatio="xMidYMid slice">
            <defs>
              <pattern id="dots" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1.2" fill="rgba(160,110,20,.18)"/>
              </pattern>
            </defs>
            <rect width="400" height="600" fill="url(#dots)"/>
            <rect x="178" y="490" width="24" height="90" rx="4" fill="rgba(140,90,10,.2)"/>
            <rect x="145" y="575" width="90" height="10" rx="5" fill="rgba(140,90,10,.22)"/>
            <rect x="100" y="346" width="200" height="8" rx="4" fill="rgba(140,90,10,.28)"/>
            <circle cx="200" cy="350" r="14" fill="rgba(140,90,10,.22)"/>
            <circle cx="200" cy="350" r="8" fill="rgba(140,90,10,.28)"/>
            <line x1="120" y1="354" x2="108" y2="405" stroke="rgba(140,90,10,.2)" strokeWidth="2.5" strokeDasharray="4 3"/>
            <line x1="280" y1="354" x2="292" y2="405" stroke="rgba(140,90,10,.2)" strokeWidth="2.5" strokeDasharray="4 3"/>
            <path d="M78 405 Q108 412 138 405" stroke="rgba(140,90,10,.28)" strokeWidth="2.5" fill="none"/>
            <path d="M80 405 Q108 428 136 405" fill="rgba(140,90,10,.1)"/>
            <path d="M262 405 Q292 412 322 405" stroke="rgba(140,90,10,.28)" strokeWidth="2.5" fill="none"/>
            <path d="M264 405 Q292 428 320 405" fill="rgba(140,90,10,.1)"/>
            <circle cx="55" cy="80" r="50" stroke="rgba(160,110,20,.12)" strokeWidth="1.5" fill="none"/>
            <circle cx="55" cy="80" r="34" stroke="rgba(160,110,20,.1)" strokeWidth="1" fill="none"/>
            <circle cx="345" cy="520" r="60" stroke="rgba(160,110,20,.12)" strokeWidth="1.5" fill="none"/>
            <circle cx="345" cy="520" r="40" stroke="rgba(160,110,20,.09)" strokeWidth="1" fill="none"/>
            <g opacity=".18">
              <rect x="38" y="175" width="36" height="44" rx="5" fill="rgba(140,90,10,.4)"/>
              <line x1="46" y1="191" x2="66" y2="191" stroke="rgba(255,255,255,.7)" strokeWidth="2"/>
              <line x1="46" y1="200" x2="66" y2="200" stroke="rgba(255,255,255,.7)" strokeWidth="2"/>
              <line x1="46" y1="209" x2="58" y2="209" stroke="rgba(255,255,255,.7)" strokeWidth="2"/>
            </g>
            <g opacity=".15">
              <rect x="320" y="135" width="32" height="40" rx="5" fill="rgba(140,90,10,.4)"/>
              <line x1="327" y1="149" x2="345" y2="149" stroke="rgba(255,255,255,.7)" strokeWidth="2"/>
              <line x1="327" y1="157" x2="345" y2="157" stroke="rgba(255,255,255,.7)" strokeWidth="2"/>
              <line x1="327" y1="165" x2="338" y2="165" stroke="rgba(255,255,255,.7)" strokeWidth="2"/>
            </g>
            <g opacity=".13" transform="translate(312,375)">
              <path d="M20 4 L34 10 L34 22 Q34 30 20 36 Q6 30 6 22 L6 10 Z" fill="rgba(140,90,10,.5)"/>
              <path d="M14 20 L18 24 L26 16" stroke="rgba(255,255,255,.8)" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
            </g>
            <g opacity=".13" transform="translate(28,375)">
              <circle cx="18" cy="18" r="13" stroke="rgba(140,90,10,.6)" strokeWidth="3" fill="none"/>
              <line x1="27" y1="27" x2="36" y2="36" stroke="rgba(140,90,10,.6)" strokeWidth="3" strokeLinecap="round"/>
            </g>
          </svg>

          {/* Content */}
          <div style={{position:'relative', zIndex:1, textAlign:'center', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', width:'100%'}}>
            <img src="/apero-logo.png" alt="Apero" style={{width:240, height:240, objectFit:'contain', display:'block', margin:'0 auto 24px', mixBlendMode:'multiply' as const}}/>
            <p style={{fontSize:52, fontWeight:900, color:'#1C1200', letterSpacing:'-2px', lineHeight:1, margin:'0 0 10px'}}>Super Legal</p>
            <p style={{fontSize:11, fontWeight:700, color:'rgba(0,0,0,.35)', letterSpacing:'.18em', textTransform:'uppercase' as const, margin:0}}>Apero Technologies Group</p>
          </div>
        </div>

        {/* Right panel */}
        <div style={{flex:1, background:'#ffffff', display:'flex', alignItems:'center', justifyContent:'center', padding:'60px 80px', minHeight:'100vh'}}>
          <div style={{width:'100%', maxWidth:460}}>

            <div style={{display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:28}}>
              <div>
                <h2 style={{fontSize:32, fontWeight:800, color:'#172B4D', letterSpacing:'-.5px', margin:'0 0 6px'}}>Xin chào</h2>
                <p style={{fontSize:15, color:'#97A0AF', margin:0}}>Đăng nhập để tiếp tục làm việc</p>
              </div>
              <span style={{fontSize:10, fontWeight:700, padding:'4px 10px', borderRadius:20, background:'#F4F5F7', color:'#5E6C84', border:'1px solid #DFE1E6', whiteSpace:'nowrap' as const, marginTop:4}}>v1.0</span>
            </div>

            <div style={{background:'#FAFBFC', borderRadius:14, border:'1px solid #EBECF0', padding:'28px', marginBottom:20}}>
              <p style={{fontSize:11, fontWeight:700, color:'#97A0AF', letterSpacing:'.08em', textTransform:'uppercase' as const, textAlign:'center' as const, margin:'0 0 12px'}}>Đăng nhập bằng tài khoản công ty</p>

              {err && (
                <div style={{marginBottom:12, padding:'8px 12px', background:'#FFEBE6', border:'1px solid #FFBDAD', borderRadius:6, display:'flex', alignItems:'flex-start', gap:8}}>
                  <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="#BF2600" strokeWidth={2} style={{flexShrink:0, marginTop:1}}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"/></svg>
                  <p style={{fontSize:12, color:'#BF2600', margin:0}}>{err}</p>
                </div>
              )}

              <div style={{display:'flex', justifyContent:'center', minHeight:44, marginBottom:4}}>
                <div ref={gRef}/>
              </div>

              {busy && (
                <div style={{display:'flex', alignItems:'center', justifyContent:'center', gap:8, marginTop:8}}>
                  <div style={{width:14, height:14, border:'2px solid #5243AA', borderTopColor:'transparent', borderRadius:'50%', animation:'spin 0.7s linear infinite'}}/>
                  <span style={{fontSize:12, color:'#97A0AF'}}>Đang xác thực...</span>
                </div>
              )}

              <div style={{display:'flex', alignItems:'center', gap:10, margin:'16px 0 12px'}}>
                <div style={{flex:1, height:1, background:'#EBECF0'}}/>
                <span style={{fontSize:10, fontWeight:700, color:'#C1C7D0', letterSpacing:'.1em', whiteSpace:'nowrap' as const}}>HOẶC DÙNG DEV MODE</span>
                <div style={{flex:1, height:1, background:'#EBECF0'}}/>
              </div>

              <div style={{display:'flex', flexDirection:'column', gap:4}}>
                {DEVS.map(u => (
                  <button key={u.email} onClick={()=>devLogin(u.email)} disabled={busy}
                    data-testid={`login-${u.email.split('@')[0]}`}
                    style={{display:'flex', alignItems:'center', gap:10, padding:'10px 12px', borderRadius:10, border:'1px solid #EBECF0', background:'#fff', cursor:'pointer', textAlign:'left' as const, opacity:busy?0.4:1, width:'100%'}}>
                    <div className={`w-9 h-9 rounded-lg ${SEC_COLORS[u.sec]} flex items-center justify-center flex-shrink-0`}>
                      <span style={{color:'white', fontSize:13, fontWeight:800}}>{u.label[0]}</span>
                    </div>
                    <div style={{flex:1}}>
                      <div style={{display:'flex', alignItems:'center', gap:5}}>
                        <span style={{fontSize:13, fontWeight:700, color:'#172B4D'}}>{u.label}</span>
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold text-white ${SEC_COLORS[u.sec]}`}>{u.sec}</span>
                      </div>
                      <p style={{fontSize:12, color:'#97A0AF', margin:0}}>{u.desc}</p>
                    </div>
                    <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="#C8D0DA" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5"/></svg>
                  </button>
                ))}
              </div>
            </div>

            <div style={{display:'flex', alignItems:'center', justifyContent:'center', gap:10}}>
              <span style={{fontSize:11, color:'#B0B8C4'}}>Super Legal v1.0</span>
              <div style={{width:3, height:3, borderRadius:'50%', background:'#DFE1E6'}}/>
              <span style={{fontSize:11, color:'#B0B8C4'}}>© 2026 Apero Technologies Group</span>
            </div>

          </div>
        </div>

      </div>
    </div>
  )
}
