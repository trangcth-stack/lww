import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { TaskDetailPage } from '../pages/TaskDetailPage'

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    interceptors: { request: { use: vi.fn() } },
    defaults: { headers: { 'Content-Type': 'application/json' } },
  },
}))

import api from '../services/api'

// Mock data using component's expected interface: { tsi, progress, documents, events }
const mockTaskDetail = {
  tsi: {
    tsi_id: '1',
    tsi_code: 'LGL-001',
    title: 'Copyright Review Request',
    status: 'IN_PROGRESS',
    priority: 'HIGH',
    due_date: '2026-04-01',
    assigned_to: 'Jane Smith',
    created_at: '2026-03-01',
  },
  progress: [
    {
      tsi_id: 'l1-1',
      tst_id: 'TST-1',
      tst_name: 'Initial Review',
      tst_level: 1,
      status: 'COMPLETED',
      children: [
        {
          tsi_id: 'l2-1',
          tst_id: 'TST-1.1',
          tst_name: 'Document Check',
          tst_level: 2,
          status: 'COMPLETED',
          children: [
            {
              tsi_id: 'l3-1',
              tst_id: 'TST-1.1.1',
              tst_name: 'Legal Analysis',
              tst_level: 3,
              status: 'IN_PROGRESS',
              children: [],
            },
          ],
        },
      ],
    },
  ],
  documents: [
    { tdi_id: 'd1', file_name: 'contract.pdf', version: 1, uploaded_by: 'John Doe', uploaded_at: '2026-03-01' },
    { tdi_id: 'd2', file_name: 'amendment.docx', version: 2, uploaded_by: 'Jane Smith', uploaded_at: '2026-03-10' },
  ],
  events: [
    { id: 'e1', event_type: 'Task Created', emp_id: 'John Doe', created_at: '2026-03-01', event_data: 'Initial creation' },
    { id: 'e2', event_type: 'Status Changed', emp_id: 'Jane Smith', created_at: '2026-03-05', event_data: 'Moved to IN_PROGRESS' },
  ],
  assignments: [],
  filters: [],
}

function renderWithRouter() {
  return render(
    <MemoryRouter initialEntries={['/legal/tasks/1']}>
      <Routes>
        <Route path="/legal/tasks/:id" element={<TaskDetailPage />} />
      </Routes>
    </MemoryRouter>
  )
}

describe('TaskDetailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // First call: task data; subsequent calls (metadata, emp): null response
    vi.mocked(api.get)
      .mockResolvedValueOnce({ data: mockTaskDetail })
      .mockResolvedValue({ data: null })
  })

  it('renders task info header', async () => {
    renderWithRouter()

    await waitFor(() => {
      expect(screen.getByTestId('task-info-header')).toBeInTheDocument()
    })

    expect(screen.getByText('Copyright Review Request')).toBeInTheDocument()
    expect(screen.getAllByText('IN_PROGRESS').length).toBeGreaterThanOrEqual(1)
  })

  it('renders progress tree section', async () => {
    renderWithRouter()

    await waitFor(() => {
      expect(screen.getByTestId('progress-tree-section')).toBeInTheDocument()
    })

    expect(screen.getByText('Progress Tree')).toBeInTheDocument()
  })

  it('renders documents section', async () => {
    renderWithRouter()

    await waitFor(() => {
      expect(screen.getByTestId('documents-section')).toBeInTheDocument()
    })

    // Component renders "Documents (N)" — use regex for partial match
    expect(screen.getByText(/Documents/)).toBeInTheDocument()
    expect(screen.getByText('contract.pdf')).toBeInTheDocument()
    expect(screen.getByText('amendment.docx')).toBeInTheDocument()
  })

  it('renders event log section', async () => {
    renderWithRouter()

    await waitFor(() => {
      expect(screen.getByTestId('event-log-section')).toBeInTheDocument()
    })

    // Component renders "Event Log (N) ▼" — use regex
    expect(screen.getByText(/Event Log/)).toBeInTheDocument()

    // Expand the event log by clicking the button
    fireEvent.click(screen.getByText(/Event Log/))

    await waitFor(() => {
      expect(screen.getByText('Task Created')).toBeInTheDocument()
      expect(screen.getByText('Status Changed')).toBeInTheDocument()
    })
  })
})
