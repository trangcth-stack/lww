import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { ARLConfigPage } from '../../../pages/legal/ARLConfigPage'
import { LegalType } from '../../../types/lf410'
import type { ARL } from '../../../types/lf410'

vi.mock('../../../api/legalApi', () => ({
  fetchARLRules: vi.fn(),
  createARL: vi.fn(),
  updateARL: vi.fn(),
  deleteARL: vi.fn(),
  fetchEmployees: vi.fn().mockResolvedValue([
    { emp_id: 'EMP001', emp_code: 'EMP001', emp_name: 'LyNT', role: 'admin' },
    { emp_id: 'EMP002', emp_code: 'EMP002', emp_name: 'TrangCTH', role: 'staff' },
  ]),
}))

const mockUser = { emp_code: 'EMP001', emp_name: 'LyNT', role: 'admin', role_legal: 'LEGAL_MANAGER' }
vi.mock('../../../stores/auth.store', () => ({
  useAuthStore: () => ({ user: mockUser }),
}))

import { fetchARLRules, createARL, updateARL, deleteARL } from '../../../api/legalApi'
const mockFetchARLRules = vi.mocked(fetchARLRules)
const mockCreateARL = vi.mocked(createARL)
const mockUpdateARL = vi.mocked(updateARL)
const mockDeleteARL = vi.mocked(deleteARL)

const mockRules: ARL[] = [
  {
    arl_id: 'ARL001', arl_code: 'R01', arl_group: 'OVERRIDE', priority_order: 1,
    country_scope: 'VN', keyword_match: 'trademark,IP', legal_type: LegalType.A_ASSET,
    default_pic_id: 'EMP001', default_pic_name: 'LyNT', sla_hours: 48,
    is_active: true, description: 'Override rule',
  },
  {
    arl_id: 'ARL002', arl_code: 'R02', arl_group: 'LF1xx', priority_order: 5,
    country_scope: null, keyword_match: null, legal_type: null,
    default_pic_id: 'EMP002', default_pic_name: 'TrangCTH', sla_hours: 120,
    is_active: false, description: 'Fallback rule',
  },
  {
    arl_id: 'ARL003', arl_code: 'R03', arl_group: 'OVERRIDE', priority_order: 2,
    country_scope: 'US', keyword_match: 'patent', legal_type: LegalType.A_ASSET,
    default_pic_id: 'EMP001', default_pic_name: 'LyNT', sla_hours: 72,
    is_active: true, description: 'US patent rule',
  },
]

describe('ARLConfigPage — Step 18', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockFetchARLRules.mockResolvedValue(mockRules)
    mockUser.role_legal = 'LEGAL_MANAGER'
  })

  function renderPage() {
    return render(
      <MemoryRouter>
        <ARLConfigPage />
      </MemoryRouter>
    )
  }

  it('TC-18.1: Manager-only access', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('arl-config-page')).toBeInTheDocument()
    })
  })

  it('TC-18.1b: Non-manager blocked', () => {
    mockUser.role_legal = 'LEGAL_STAFF'
    renderPage()
    expect(screen.getByText(/Chỉ dành cho Manager/)).toBeInTheDocument()
  })

  it('TC-18.2: 4 tabs render', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('tab-OVERRIDE')).toBeInTheDocument()
    })
    expect(screen.getByTestId('tab-LF1xx')).toBeInTheDocument()
    expect(screen.getByTestId('tab-LF2xx')).toBeInTheDocument()
    expect(screen.getByTestId('tab-LF3xx')).toBeInTheDocument()
  })

  it('TC-18.3: Tab switch filters rules', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('tab-OVERRIDE')).toBeInTheDocument()
    })
    // Default tab shows OVERRIDE rules (R01 and R03)
    expect(screen.getByText('R01')).toBeInTheDocument()
    expect(screen.getByText('R03')).toBeInTheDocument()

    // Switch to LF1xx
    await act(async () => {
      await userEvent.click(screen.getByTestId('tab-LF1xx'))
    })
    expect(screen.getByText('R02')).toBeInTheDocument()
    expect(screen.queryByText('R01')).not.toBeInTheDocument()
  })

  it('TC-18.4: Sorted by priority_order (TC-17.10)', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByText('R01')).toBeInTheDocument()
    })
    const rows = screen.getAllByTestId(/^arl-row-/)
    // R01 (priority 1) should come before R03 (priority 2) in OVERRIDE tab
    const codes = rows.map(r => r.querySelector('[data-testid^="arl-code-"]')?.textContent)
    expect(codes.indexOf('R01')).toBeLessThan(codes.indexOf('R03'))
  })

  it('TC-18.5: Keywords as tag badges (TC-17.11)', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByText('R01')).toBeInTheDocument()
    })
    // R01 has keyword_match "trademark,IP" → 2 keyword badges
    expect(screen.getByText('trademark')).toBeInTheDocument()
    expect(screen.getByText('IP')).toBeInTheDocument()
  })

  it('TC-18.6: Active badge green/gray (inline style)', async () => {
    mockFetchARLRules.mockResolvedValue(mockRules)
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('active-badge-ARL001')).toBeInTheDocument()
    })
    // Active rule uses var(--ut3-bg) or oklch green — check style exists
    const activeBadge = screen.getByTestId('active-badge-ARL001') as HTMLElement
    expect(activeBadge.style.background).not.toBe('')
    // Switch to LF1xx to see inactive
    await act(async () => {
      await userEvent.click(screen.getByTestId('tab-LF1xx'))
    })
    const inactiveBadge = screen.getByTestId('active-badge-ARL002') as HTMLElement
    expect(inactiveBadge.style.background).not.toBe('')
  })

  it('TC-18.7: Edit opens pre-filled dialog', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByText('R01')).toBeInTheDocument()
    })
    await act(async () => {
      await userEvent.click(screen.getByTestId('edit-ARL001'))
    })
    expect(screen.getByTestId('arl-edit-dialog')).toBeInTheDocument()
    // Check pre-filled code
    expect((screen.getByTestId('field-arl_code') as HTMLInputElement).value).toBe('R01')
  })

  it('TC-18.8: Dialog has key fields', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByText('R01')).toBeInTheDocument()
    })
    await act(async () => {
      await userEvent.click(screen.getByTestId('edit-ARL001'))
    })
    expect(screen.getByTestId('field-arl_code')).toBeInTheDocument()
    expect(screen.getByTestId('field-arl_group')).toBeInTheDocument()
    expect(screen.getByTestId('field-priority_order')).toBeInTheDocument()
    expect(screen.getByTestId('field-country_scope')).toBeInTheDocument()
    expect(screen.getByTestId('field-keyword_match')).toBeInTheDocument()
    expect(screen.getByTestId('field-legal_type_match')).toBeInTheDocument()
    expect(screen.getByTestId('field-default_pic_id')).toBeInTheDocument()
    expect(screen.getByTestId('field-sla_hours')).toBeInTheDocument()
    expect(screen.getByTestId('field-is_active')).toBeInTheDocument()
    expect(screen.getByTestId('field-description')).toBeInTheDocument()
  })

  it('TC-18.9: Delete confirmation (TC-17.12)', async () => {
    mockDeleteARL.mockResolvedValue(undefined)
    renderPage()
    await waitFor(() => {
      expect(screen.getByText('R01')).toBeInTheDocument()
    })
    await act(async () => {
      await userEvent.click(screen.getByTestId('delete-ARL001'))
    })
    // Confirm dialog appears
    expect(screen.getByText(/Xác nhận xóa/)).toBeInTheDocument()
    await act(async () => {
      await userEvent.click(screen.getByTestId('btn-confirm-delete'))
    })
    expect(mockDeleteARL).toHaveBeenCalledWith('ARL001')
  })

  it('TC-18.10: Active toggle inline (TC-17.13)', async () => {
    mockUpdateARL.mockResolvedValue({ ...mockRules[0], is_active: false })
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('toggle-active-ARL001')).toBeInTheDocument()
    })
    await act(async () => {
      await userEvent.click(screen.getByTestId('toggle-active-ARL001'))
    })
    expect(mockUpdateARL).toHaveBeenCalledWith('ARL001', { is_active: false })
  })

  it('TC-18.11: [+ Thêm rule] opens empty dialog', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('btn-add-rule')).toBeInTheDocument()
    })
    await act(async () => {
      await userEvent.click(screen.getByTestId('btn-add-rule'))
    })
    expect(screen.getByTestId('arl-edit-dialog')).toBeInTheDocument()
    expect((screen.getByTestId('field-arl_code') as HTMLInputElement).value).toBe('')
  })

  it('TC-18.12: Save calls API', async () => {
    mockCreateARL.mockResolvedValue({ ...mockRules[0], arl_id: 'ARL_NEW' })
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('btn-add-rule')).toBeInTheDocument()
    })
    await act(async () => {
      await userEvent.click(screen.getByTestId('btn-add-rule'))
    })
    // Fill required fields
    await act(async () => {
      await userEvent.type(screen.getByTestId('field-arl_code'), 'R99')
      await userEvent.type(screen.getByTestId('field-priority_order'), '10')
      await userEvent.type(screen.getByTestId('field-sla_hours'), '48')
    })
    await act(async () => {
      await userEvent.click(screen.getByTestId('btn-save-rule'))
    })
    expect(mockCreateARL).toHaveBeenCalled()
  })
})
