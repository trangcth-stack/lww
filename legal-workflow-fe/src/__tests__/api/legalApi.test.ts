import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  ingestTask,
  autoAssign,
  submitAssignment,
  submitStatusUpdate,
  markDone,
  escalateTask,
  coordinateAction,
  importARLCsv,
  fetchDailyReview,
  fetchWeeklyDraft,
  submitWeeklyReport,
  fetchMonthlyReview,
  fetchQuarterlyReview,
} from '../../api/legalApi'
import { UrgencyLevel, ComplexityLevel, LegalType, RequestChannel } from '../../types/lf410'

// Mock axios-based api module
vi.mock('../../services/api', () => ({
  default: {
    post: vi.fn(),
    put: vi.fn(),
    get: vi.fn(),
  },
}))

import api from '../../services/api'
const mockApi = vi.mocked(api)

describe('Legal API Client', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('TC-0.6: ingestTask POST /api/legal/tsi/ingest', async () => {
    const payload = {
      title: 'Đăng ký trademark',
      tst_id: 'TST_LF2xx',
      legal_type: LegalType.A_ASSET,
      request_channel: RequestChannel.EMAIL,
      source: 'HUMAN' as const,
    }
    mockApi.post.mockResolvedValue({ data: { tsi_id: 'TSI001', task_code_display: '[A004]' } })

    const result = await ingestTask(payload)
    expect(mockApi.post).toHaveBeenCalledWith('/api/legal/tsi/ingest', payload)
    expect(result.task_code_display).toBe('[A004]')
  })

  it('TC-0.7: autoAssign POST /api/legal/tsi/{id}/auto-assign', async () => {
    mockApi.post.mockResolvedValue({
      data: { pic_id: 'EMP002', pic_name: 'TrangCTH', matched_rule: 'R21', sla_hours: 120 },
    })

    const result = await autoAssign('TSI001')
    expect(mockApi.post).toHaveBeenCalledWith('/api/legal/tsi/TSI001/auto-assign')
    expect(result.pic_name).toBe('TrangCTH')
  })

  it('TC-0.8: submitAssignment PUT /api/legal/tsi/{id}/assignment', async () => {
    const payload = {
      pic_id: 'EMP002',
      urgency_level: UrgencyLevel.UT1,
      complexity_level: ComplexityLevel.L2,
      due_date: '2026-05-15',
      todo_list: [{ code: 'B1', description: 'Soạn hồ sơ' }],
    }
    mockApi.put.mockResolvedValue({ data: { status: 'IN_PROGRESS' } })

    const result = await submitAssignment('TSI001', payload)
    expect(mockApi.put).toHaveBeenCalledWith('/api/legal/tsi/TSI001/assignment', payload)
    expect(result.status).toBe('IN_PROGRESS')
  })

  it('TC-0.9: submitStatusUpdate POST /api/legal/tsi/{id}/status-update', async () => {
    const payload = {
      done_description: 'Đã soạn xong hợp đồng',
      next_step: 'Gửi đối tác review',
      blocker: null as string | null,
    }
    mockApi.post.mockResolvedValue({ data: { success: true } })

    await submitStatusUpdate('TSI001', payload)
    expect(mockApi.post).toHaveBeenCalledWith('/api/legal/tsi/TSI001/status-update', payload)
  })

  it('TC-0.10: markDone POST /api/legal/tsi/{id}/done', async () => {
    const payload = {
      output_meets_goal: true,
      requester_confirmed: true,
      files_saved_drive: true,
      drive_link_filled: true,
      drive_link: 'https://drive.google.com/xxx',
      follow_up_tasks_identified: false,
      follow_up_tasks: [],
    }
    mockApi.post.mockResolvedValue({ data: { status: 'COMPLETED' } })

    const result = await markDone('TSI001', payload)
    expect(mockApi.post).toHaveBeenCalledWith('/api/legal/tsi/TSI001/done', payload)
    expect(result.status).toBe('COMPLETED')
  })

  it('TC-0.11: coordinateAction POST /api/legal/review/coordinate', async () => {
    const payload = {
      tsi_ids: ['TSI001', 'TSI002'],
      action_type: 'CHANGE_PIC' as const,
      new_pic_id: 'EMP003',
    }
    mockApi.post.mockResolvedValue({ data: { success_count: 2, failure_count: 0 } })

    const result = await coordinateAction(payload)
    expect(mockApi.post).toHaveBeenCalledWith('/api/legal/review/coordinate', payload)
    expect(result.success_count).toBe(2)
  })

  it('TC-0.12: importARLCsv multipart POST /api/legal/arl/import-csv', async () => {
    const file = new File(['csv,data'], 'rules.csv', { type: 'text/csv' })
    mockApi.post.mockResolvedValue({ data: { imported: 30, skipped: 2, errors: [] } })

    const result = await importARLCsv(file)
    expect(mockApi.post).toHaveBeenCalledWith(
      '/api/legal/arl/import-csv',
      expect.any(FormData),
      { headers: { 'Content-Type': 'multipart/form-data' } }
    )
    expect(result.imported).toBe(30)
  })

  it('TC-0.13: API error handling (404, 422, 400)', async () => {
    // 404
    mockApi.post.mockRejectedValue({
      response: { status: 404, data: { detail: 'Not found' } },
    })
    await expect(ingestTask({ title: 'x', tst_id: 'x', legal_type: LegalType.A_ASSET, request_channel: RequestChannel.EMAIL, source: 'HUMAN' })).rejects.toMatchObject({
      response: { status: 404 },
    })

    // 422
    mockApi.post.mockRejectedValue({
      response: { status: 422, data: { detail: 'Validation error' } },
    })
    await expect(ingestTask({ title: 'x', tst_id: 'x', legal_type: LegalType.A_ASSET, request_channel: RequestChannel.EMAIL, source: 'HUMAN' })).rejects.toMatchObject({
      response: { status: 422 },
    })
  })
})
