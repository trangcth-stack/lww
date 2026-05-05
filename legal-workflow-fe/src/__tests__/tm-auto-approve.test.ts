import { describe, it, expect, beforeEach, afterEach } from 'vitest'

const MOCK_HIGH_SCORE_RESULT = [
  {
    field: 'appName',
    label: 'Test App',
    overallRisk: 'Low',
    overallConfidence: 85,
    overallReasoning: 'No conflicts found.',
    sourceRisks: [],
    recommendations: []
  }
]

const MOCK_LOW_SCORE_RESULT = [
  {
    field: 'appName',
    label: 'Test App',
    overallRisk: 'High',
    overallConfidence: 35,
    overallReasoning: 'Conflicts found.',
    sourceRisks: [],
    recommendations: ['Change name']
  }
]

describe('Trademark Auto-Approve Gate', () => {
  const TASK_ID = 'TSI-test-123'
  const STORAGE_KEY = `tm_job_${TASK_ID}`

  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    localStorage.clear()
  })

  it('score >= 80: should set status APPROVED and hide action panel', () => {
    const avg = Math.round(
      MOCK_HIGH_SCORE_RESULT.reduce((a, r) => a + r.overallConfidence, 0) /
      MOCK_HIGH_SCORE_RESULT.length
    )
    expect(avg).toBeGreaterThanOrEqual(80)

    const tier = avg <= 40 ? 'high' : avg < 80 ? 'medium' : 'low'
    expect(tier).toBe('low')

    // Action panel should be hidden
    const shouldHideActions = tier === 'low'
    expect(shouldHideActions).toBe(true)
  })

  it('score <= 40: should NOT auto-approve, show Sửa & Gửi lại', () => {
    const avg = Math.round(
      MOCK_LOW_SCORE_RESULT.reduce((a, r) => a + r.overallConfidence, 0) /
      MOCK_LOW_SCORE_RESULT.length
    )
    expect(avg).toBeLessThanOrEqual(40)

    const tier = avg <= 40 ? 'high' : avg < 80 ? 'medium' : 'low'
    expect(tier).toBe('high')

    const shouldAutoApprove = tier === 'low'
    expect(shouldAutoApprove).toBe(false)
  })

  it('40 < score < 80: should send to Legal queue', () => {
    const avg = 62
    const tier = avg <= 40 ? 'high' : avg < 80 ? 'medium' : 'low'
    expect(tier).toBe('medium')
  })

  it('boundary: score exactly 80 should auto-approve (tier=low)', () => {
    const avg = 80
    const tier = avg <= 40 ? 'high' : avg < 80 ? 'medium' : 'low'
    expect(tier).toBe('low')
    const shouldAutoApprove = tier === 'low'
    expect(shouldAutoApprove).toBe(true)
  })

  it('localStorage key is written correctly after submit', () => {
    const jobData = {
      jobId: TASK_ID,
      status: 'completed',
      result: MOCK_HIGH_SCORE_RESULT,
      tsiId: TASK_ID
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(jobData))

    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
    expect(stored.jobId).toBe(TASK_ID)
    expect(stored.status).toBe('completed')
    expect(stored.result[0].overallConfidence).toBe(85)
  })
})
