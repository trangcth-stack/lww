import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout'
import { DashboardPage } from './pages/DashboardPage'
import { MyTasksPage } from './pages/MyTasksPage'
import { CreateTaskPage } from './pages/CreateTaskPage'
import { TaskDetailPage } from './pages/TaskDetailPage'
import { ConfigTSTPage } from './pages/ConfigTSTPage'
import { ConfigTRTPage } from './pages/ConfigTRTPage'
import { ConfigTDTPage } from './pages/ConfigTDTPage'
import { ConfigFiltersPage } from './pages/ConfigFiltersPage'
import { SLAReportPage } from './pages/SLAReportPage'
import { WorkloadReportPage } from './pages/WorkloadReportPage'
import { LoginPage } from './pages/LoginPage'
import { PolicyPreviewPage } from './pages/PolicyPreviewPage'
import { useAuthStore } from './stores/auth.store'
import api from './services/api'

/**
 * Auto-recovery: if the stored token is an offline dev token and the backend
 * is reachable again, automatically clear stale auth and redirect to login
 * so the user can get a real JWT without manual DevTools intervention.
 */
function useAutoRecovery() {
  const token = useAuthStore(s => s.token)
  const user = useAuthStore(s => s.user)
  const clearAuth = useAuthStore(s => s.clearAuth)
  const setAuth = useAuthStore(s => s.setAuth)

  useEffect(() => {
    if (!token) return

    const isOffline = token.startsWith('dev-offline-token-')

    if (isOffline) {
      const email = user?.google_email
      if (!email) { clearAuth(); return }

      // Try to re-auth with real backend
      api.post('/api/auth/login', { email })
        .then(res => {
          const d = res.data?.data
          if (d?.token && d?.user) {
            const u = d.user
            const isAdmin = u.empsec === 'SEC4' || u.role_legal === 'Approver' || u.role_legal === 'Checker'
            setAuth(d.token, {
              emp_code: u.emp_code, emp_name: u.emp_name,
              role: isAdmin ? 'ADMIN' : 'PRODUCT_MANAGER',
              empsec: u.empsec, pt_allowed: u.pt_allowed, cdt_allowed: u.cdt_allowed,
              krf_level: u.krf_level, cdt_1: u.cdt_1, role_legal: u.role_legal, google_email: u.google_email,
            })
            // Force page reload so all components refetch with real token
            window.location.reload()
          }
        })
        .catch(() => {
          // Backend still offline — keep offline token
        })
    }
  }, []) // only on mount
}

function App() {
  const token = useAuthStore((s) => s.token)
  useAutoRecovery()

  return (
    <BrowserRouter>
      <Routes>
        {!token ? (
          <>
            <Route path="/login" element={<LoginPage />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </>
        ) : (
          <>
            <Route path="/legal" element={<AppLayout />}>
              <Route index element={<DashboardPage />} />
              <Route path="tasks" element={<MyTasksPage />} />
              <Route path="tasks/new" element={<CreateTaskPage />} />
              <Route path="tasks/:id" element={<TaskDetailPage />} />
              <Route path="policy-preview" element={<PolicyPreviewPage />} />
              <Route path="config/tst" element={<ConfigTSTPage />} />
              <Route path="config/trt" element={<ConfigTRTPage />} />
              <Route path="config/tdt" element={<ConfigTDTPage />} />
              <Route path="config/filters" element={<ConfigFiltersPage />} />
              <Route path="reports/sla" element={<SLAReportPage />} />
              <Route path="reports/workload" element={<WorkloadReportPage />} />
              <Route path="settings" element={<div>Settings</div>} />
            </Route>
            <Route path="/login" element={<Navigate to="/legal" replace />} />
            <Route path="*" element={<Navigate to="/legal" replace />} />
          </>
        )}
      </Routes>
    </BrowserRouter>
  )
}

export default App
