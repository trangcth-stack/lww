import { describe, it, expect } from 'vitest'
import {
  UrgencyLevel,
  ComplexityLevel,
  LegalType,
  RequestChannel,
  TaskStatus,
  EventType,
  ARLGroup,
  WRPStatus,
  VGTStatus,
} from '../../types/lf410'
import type { TSIExtended, ARL, WRP, PLG, CLG, VGT, IngestTaskPayload, AssignmentPayload, StatusUpdatePayload, DoneChecklistPayload, CoordinatePayload, AutoAssignResponse, DailyReviewResponse, WeeklyDraftResponse, MonthlyReviewResponse, QuarterlyReviewResponse } from '../../types/lf410'

describe('LF410 TypeScript Types', () => {
  it('TC-0.1: TSIExtended has all 10 new fields with correct types', () => {
    const tsi: TSIExtended = {
      tsi_id: 'TSI001',
      title: 'Test task',
      description: 'desc',
      goal: 'goal',
      tst_id: 'TST001',
      status: TaskStatus.NOT_START,
      created_at: '2026-04-15T00:00:00Z',
      updated_at: '2026-04-15T00:00:00Z',
      // 10 new fields
      urgency_level: UrgencyLevel.UT1,
      complexity_level: ComplexityLevel.L1,
      legal_type: LegalType.A_ASSET,
      request_channel: RequestChannel.EMAIL,
      requested_by_external: 'Marketing Team',
      main_supporter_id: 'EMP002',
      drive_link: 'https://drive.google.com/xxx',
      vendor_used: 'VEN001',
      cancel_reason: null,
      task_code_display: '[A004]',
    }

    expect(tsi.urgency_level).toBe(UrgencyLevel.UT1)
    expect(tsi.complexity_level).toBe(ComplexityLevel.L1)
    expect(tsi.legal_type).toBe(LegalType.A_ASSET)
    expect(tsi.request_channel).toBe(RequestChannel.EMAIL)
    expect(tsi.requested_by_external).toBe('Marketing Team')
    expect(tsi.main_supporter_id).toBe('EMP002')
    expect(tsi.drive_link).toBe('https://drive.google.com/xxx')
    expect(tsi.vendor_used).toBe('VEN001')
    expect(tsi.cancel_reason).toBeNull()
    expect(tsi.task_code_display).toBe('[A004]')
  })

  it('TC-0.2: EventType enum has exactly 22 values', () => {
    const values = Object.values(EventType)
    expect(values).toHaveLength(22)
    // 8 existing
    expect(values).toContain('CREATE')
    expect(values).toContain('UPLOAD')
    expect(values).toContain('VIEW')
    expect(values).toContain('UPDATE')
    expect(values).toContain('COMMENT')
    expect(values).toContain('APPROVE')
    expect(values).toContain('REJECT')
    expect(values).toContain('REASSIGN')
    // 14 new
    expect(values).toContain('REQUEST_RECEIVED')
    expect(values).toContain('TASK_INGESTED')
    expect(values).toContain('AUTO_ASSIGNED')
    expect(values).toContain('MANAGER_REVIEWED')
    expect(values).toContain('ASSIGNMENT_SET')
    expect(values).toContain('STATUS_UPDATE')
    expect(values).toContain('BLOCKER_REPORTED')
    expect(values).toContain('ESCALATION_BOD')
    expect(values).toContain('DAILY_REVIEW')
    expect(values).toContain('COORDINATION_ACTION')
    expect(values).toContain('WEEKLY_REPORT_SUBMITTED')
    expect(values).toContain('DONE_CHECKLIST_PASS')
    expect(values).toContain('MONTHLY_REVIEW')
    expect(values).toContain('QUARTERLY_ALIGNMENT')
  })

  it('TC-0.3: UrgencyLevel has UT1, UT2, UT3', () => {
    expect(Object.values(UrgencyLevel)).toEqual(['UT1', 'UT2', 'UT3'])
  })

  it('TC-0.4: ComplexityLevel has L1, L2, L3, L4', () => {
    expect(Object.values(ComplexityLevel)).toEqual(['L1', 'L2', 'L3', 'L4'])
  })

  it('TC-0.5: TaskStatus includes NOT_START', () => {
    const values = Object.values(TaskStatus)
    expect(values).toContain('NOT_START')
    expect(values).toContain('IN_PROGRESS')
    expect(values).toContain('COMPLETED')
    expect(values).toContain('CANCELLED')
  })
})
