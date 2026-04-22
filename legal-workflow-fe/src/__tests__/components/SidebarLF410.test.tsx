import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import userEvent from '@testing-library/user-event'
import { Sidebar } from '../../components/layout/Sidebar'
import { useAuthStore } from '../../stores/auth.store'

// Helper to render sidebar with specific user
function renderSidebar(userOverride?: Partial<ReturnType<typeof useAuthStore.getState>['user']>) {
  const defaultUser = {
    emp_code: 'EMP001',
    emp_name: 'LyNT',
    role: 'ADMIN',
    empsec: 'SEC4',
    role_legal: 'LEGAL_MANAGER',
  }
  useAuthStore.setState({
    token: 'test-token',
    user: { ...defaultUser, ...userOverride } as any,
  })
  return render(
    <MemoryRouter initialEntries={['/legal']}>
      <Sidebar />
    </MemoryRouter>
  )
}

describe('Sidebar LF410 Navigation', () => {
  it('TC-1.1: renders NOWA200 Queue nav item', () => {
    renderSidebar()
    expect(screen.getByText('NOWA200 Queue')).toBeInTheDocument()
  })

  it('TC-1.2: renders Daily Review nav item', () => {
    renderSidebar()
    expect(screen.getByText('Daily Review')).toBeInTheDocument()
  })

  it('TC-1.3: renders Weekly Report nav item', () => {
    renderSidebar()
    expect(screen.getByText('Weekly Report')).toBeInTheDocument()
  })

  it('TC-1.4: renders Voi Tổng nav item', () => {
    renderSidebar()
    expect(screen.getByText('Voi Tổng')).toBeInTheDocument()
  })

  it('TC-1.5: renders Assignment Rules in config section', () => {
    renderSidebar()
    expect(screen.getByText('Assignment Rules')).toBeInTheDocument()
  })

  it('TC-1.6: LF410 nav items placed after existing My Tasks', () => {
    renderSidebar()
    const sidebar = screen.getByTestId('sidebar')
    const allLinks = sidebar.querySelectorAll('a')
    const labels = Array.from(allLinks).map((a) => a.textContent?.trim())
    const myTasksIndex = labels.findIndex((l) => l?.includes('My Tasks'))
    const queueIndex = labels.findIndex((l) => l?.includes('NOWA200 Queue'))
    expect(queueIndex).toBeGreaterThan(myTasksIndex)
  })

  it('TC-1.7: Clicking NOWA200 Queue links to /legal/queue', () => {
    renderSidebar()
    const link = screen.getByText('NOWA200 Queue').closest('a')
    expect(link).toHaveAttribute('href', '/legal/queue')
  })

  it('TC-1.8: LEGAL_MANAGER sees all 5 LF410 items', () => {
    renderSidebar({ role_legal: 'LEGAL_MANAGER' })
    expect(screen.getByText('NOWA200 Queue')).toBeInTheDocument()
    expect(screen.getByText('Daily Review')).toBeInTheDocument()
    expect(screen.getByText('Weekly Report')).toBeInTheDocument()
    expect(screen.getByText('Voi Tổng')).toBeInTheDocument()
    expect(screen.getByText('Assignment Rules')).toBeInTheDocument()
  })

  it('TC-1.9: Non-manager sees only Queue + Weekly Report', () => {
    renderSidebar({ role_legal: 'LEGAL_STAFF', empsec: 'SEC2', role: 'PRODUCT_MANAGER' })
    expect(screen.getByText('NOWA200 Queue')).toBeInTheDocument()
    expect(screen.getByText('Weekly Report')).toBeInTheDocument()
    expect(screen.queryByText('Daily Review')).not.toBeInTheDocument()
    expect(screen.queryByText('Voi Tổng')).not.toBeInTheDocument()
    expect(screen.queryByText('Assignment Rules')).not.toBeInTheDocument()
  })

  it('TC-1.10: Each LF410 route has correct href', () => {
    renderSidebar()
    const links: Record<string, string> = {
      'NOWA200 Queue': '/legal/queue',
      'Daily Review': '/legal/daily-review',
      'Weekly Report': '/legal/weekly-report',
      'Voi Tổng': '/legal/voi-tong',
      'Assignment Rules': '/legal/config/assignment-rules',
    }
    for (const [label, path] of Object.entries(links)) {
      const link = screen.getByText(label).closest('a')
      expect(link).toHaveAttribute('href', path)
    }
  })
})
