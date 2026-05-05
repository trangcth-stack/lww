import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { createContext, useContext, useState, useCallback } from 'react'
import '../../styles/global.css'

interface HeaderCtx {
  title: string
  subtitle?: string
  actions?: React.ReactNode
  setHeader: (t: string, s?: string, a?: React.ReactNode) => void
}

const HeaderContext = createContext<HeaderCtx>({ title: '', setHeader: () => {} })
export const useHeader = () => useContext(HeaderContext)

export function AppLayout() {
  const [title, setTitle] = useState('')
  const [subtitle, setSubtitle] = useState<string | undefined>()
  const [actions, setActions] = useState<React.ReactNode>(null)

  const setHeader = useCallback((t: string, s?: string, a?: React.ReactNode) => {
    setTitle(t); setSubtitle(s); setActions(a)
  }, [])

  return (
    <HeaderContext.Provider value={{ title, subtitle, actions, setHeader }}>
      <div style={{ display:'flex', height:'100vh', background:'#F4F5F7' }}>
        <Sidebar />
        <div style={{ flex:1, display:'flex', flexDirection:'column', minWidth:0 }}>
          <header style={{ height:48, background:'#FFFFFF', borderBottom:'1px solid #EBECF0', flexShrink:0, display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0 20px' }}>
            <div style={{ display:'flex', alignItems:'center', gap:8 }}>
              {title && <h1 style={{ fontSize:16, fontWeight:700, color:'#172B4D', margin:0 }}>{title}</h1>}
              {subtitle && <span style={{ fontSize:13, color:'#97A0AF' }}>{subtitle}</span>}
              {import.meta.env.VITE_STAGING === 'true' && (
                <span style={{ fontSize:10, fontWeight:700, textTransform:'uppercase' as const, letterSpacing:'0.05em', background:'#FFF0B3', color:'#172B4D', padding:'2px 8px', borderRadius:3 }}>Staging</span>
              )}
            </div>
            {actions && <div style={{ flexShrink:0 }}>{actions}</div>}
          </header>
          <main style={{ flex:1, overflowY:'auto', background:'#F4F5F7', padding:'16px 20px' }}>
            <Outlet />
          </main>
        </div>
      </div>
    </HeaderContext.Provider>
  )
}
