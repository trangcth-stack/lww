// ============================================
// LF410 API Client — AP §6.4 endpoints
// ============================================

import api from '../services/api'
import type {
  IngestTaskPayload,
  IngestTaskResponse,
  AutoAssignResponse,
  AssignmentPayload,
  AssignmentResponse,
  StatusUpdatePayload,
  EscalatePayload,
  DoneChecklistPayload,
  DoneResponse,
  CoordinatePayload,
  CoordinateResponse,
  ARLImportResponse,
  DailyReviewResponse,
  WeeklyDraftResponse,
  MonthlyReviewResponse,
  QuarterlyReviewResponse,
  ARL,
  TSIExtended,
  TSEV,
  EMP,
} from '../types/lf410'

// --- Helper: unwrap BE send_success wrapper ---
function unwrap<T>(data: unknown): T {
  const d = data as Record<string, unknown>
  return (d?.data ?? d) as T
}

// --- LF411–LF417 Core ---

/** POST /api/legal/tsi/ingest — Nhập task mới */
export async function ingestTask(payload: IngestTaskPayload): Promise<IngestTaskResponse> {
  const { data } = await api.post('/api/legal/tsi/ingest', payload)
  const raw = unwrap<Record<string, unknown>>(data)
  // Normalize BE TSI response → FE IngestTaskResponse
  return {
    tsi_id: (raw.tsi_id as string) ?? '',
    task_code_display: (raw.task_code_display as string) ?? '',
    status: (raw.status as IngestTaskResponse['status']) ?? 'NOT_START',
  }
}

/** POST /api/legal/tsi/{id}/auto-assign — Run ARL matching */
export async function autoAssign(tsiId: string): Promise<AutoAssignResponse> {
  const { data } = await api.post(`/api/legal/tsi/${tsiId}/auto-assign`)
  const raw = unwrap<Record<string, unknown>>(data)
  // BE returns updated TSI with assignment info; map to FE AutoAssignResponse
  return {
    pic_id: (raw.assigned_to as string) ?? '',
    pic_name: (raw.pic_name as string) ?? '',
    default_backup_id: (raw.default_backup_id as string) ?? null,
    default_backup_name: (raw.default_backup_name as string) ?? null,
    matched_rule: (raw.matched_rule as string) ?? '',
    match_reason: (raw.match_reason as string) ?? undefined,
    sla_hours: (raw.sla_hours as number) ?? 0,
    sla_display: (raw.sla_display as string) ?? undefined,
  }
}

/** PUT /api/legal/tsi/{id}/assignment — Manual assign/override */
export async function submitAssignment(tsiId: string, payload: AssignmentPayload): Promise<AssignmentResponse> {
  const { data } = await api.put(`/api/legal/tsi/${tsiId}/assignment`, payload)
  const raw = unwrap<Record<string, unknown>>(data)
  return {
    tsi_id: (raw.tsi_id as string) ?? tsiId,
    status: (raw.status as string) ?? '',
  }
}

/** POST /api/legal/tsi/{id}/status-update — Cập nhật Hiện trạng */
export async function submitStatusUpdate(tsiId: string, payload: StatusUpdatePayload): Promise<void> {
  await api.post(`/api/legal/tsi/${tsiId}/status-update`, payload)
}

/** POST /api/legal/tsi/{id}/escalate — Báo blocker */
export async function escalateTask(tsiId: string, payload: EscalatePayload): Promise<void> {
  await api.post(`/api/legal/tsi/${tsiId}/escalate`, payload)
}

/** POST /api/legal/tsi/{id}/done — Mark done + checklist */
export async function markDone(tsiId: string, payload: DoneChecklistPayload): Promise<DoneResponse> {
  const { data } = await api.post(`/api/legal/tsi/${tsiId}/done`, payload)
  const raw = unwrap<Record<string, unknown>>(data)
  return {
    tsi_id: (raw.tsi_id as string) ?? tsiId,
    status: (raw.status as string) ?? '',
    follow_up_created: (raw.follow_up_created as string[]) ?? undefined,
  }
}

// --- Management ---

/** POST /api/legal/review/coordinate — Điều phối (đổi PIC, DDL...) */
export async function coordinateAction(payload: CoordinatePayload): Promise<CoordinateResponse> {
  const { data } = await api.post('/api/legal/review/coordinate', payload)
  const raw = unwrap<Record<string, unknown>>(data)
  return {
    success_count: (raw.success_count as number) ?? 0,
    failure_count: (raw.failure_count as number) ?? 0,
    errors: (raw.errors as CoordinateResponse['errors']) ?? undefined,
  }
}

/** GET /api/legal/review/daily — Daily Review Dashboard */
export async function fetchDailyReview(date?: string): Promise<DailyReviewResponse> {
  const params = date ? { date } : {}
  const { data } = await api.get('/api/legal/review/daily', { params })
  const raw = unwrap<Record<string, unknown>>(data)

  // Normalize BE field names → FE DailyReviewResponse
  // BE: urgent_tasks, approaching_deadline, overdue_tasks, stale_blockers, workload_by_employee
  // FE: ut1_tasks, deadline_tasks, overdue_tasks, blocker_tasks, workload
  return {
    ut1_tasks: (raw.urgent_tasks as TSIExtended[]) ?? [],
    deadline_tasks: (raw.approaching_deadline as TSIExtended[]) ?? [],
    overdue_tasks: (raw.overdue_tasks as TSIExtended[]) ?? [],
    blocker_tasks: normalizeBlockerTasks(raw.stale_blockers),
    workload: normalizeWorkload(raw.workload_by_employee),
  }
}

/** Normalize stale_blockers list — BE uses tsi_title, blocker_age_days, reported_at */
function normalizeBlockerTasks(raw: unknown): DailyReviewResponse['blocker_tasks'] {
  if (!raw || !Array.isArray(raw)) return []
  return (raw as Record<string, unknown>[]).map((item) => ({
    tsi_id: (item.tsi_id as string) ?? '',
    title: (item.tsi_title as string) ?? (item.title as string) ?? '',
    blocker_since: (item.reported_at as string) ?? undefined,
    blocker_days: (item.blocker_age_days as number) ?? undefined,
  })) as DailyReviewResponse['blocker_tasks']
}

/** Normalize workload_by_employee dict → array */
function normalizeWorkload(raw: unknown): DailyReviewResponse['workload'] {
  if (!raw) return []
  if (Array.isArray(raw)) return raw
  // BE returns dict: { emp_id: { emp_name, in_progress, completed, ... } }
  const dict = raw as Record<string, Record<string, unknown>>
  return Object.entries(dict).map(([empId, info]) => ({
    emp_id: empId,
    emp_name: (info.emp_name as string) ?? empId,
    task_count: ((info.in_progress as number) ?? 0) + ((info.not_start as number) ?? 0) + ((info.completed as number) ?? 0),
  }))
}

/** GET /api/legal/weekly/draft — Auto-populate WRP draft */
export async function fetchWeeklyDraft(week: string): Promise<WeeklyDraftResponse> {
  const { data } = await api.get('/api/legal/weekly/draft', { params: { week } })
  // BE returns { success, data: { wrp_id, section_a_data (JSON string), ... } }
  const raw = unwrap<Record<string, unknown>>(data)
  const safeParse = (val: unknown) => {
    if (!val) return val
    if (typeof val === 'string') try { return JSON.parse(val) } catch { return val }
    return val
  }
  return {
    wrp_id: (raw.wrp_id as string) ?? '',
    week_start: (raw.week_start as string) ?? '',
    section_a: (safeParse(raw.section_a_data) as WeeklyDraftResponse['section_a']) ?? {},
    section_b: (safeParse(raw.section_b_data) as WeeklyDraftResponse['section_b']) ?? [],
    section_c: (safeParse(raw.section_c_data) as WeeklyDraftResponse['section_c']) ?? [],
    section_d: (safeParse(raw.section_d_data) as WeeklyDraftResponse['section_d']) ?? [],
    section_e: (raw.section_e_data as string) ?? null,
    status: (raw.status as WeeklyDraftResponse['status']) ?? 'DRAFT',
  }
}

/** POST /api/legal/weekly/{id}/submit — Submit WRP */
export async function submitWeeklyReport(wrpId: string, sectionE?: string): Promise<void> {
  await api.post(`/api/legal/weekly/${wrpId}/submit`, { section_e_data: sectionE })
}

/** GET /api/legal/review/monthly — Monthly KPI */
export async function fetchMonthlyReview(month: string): Promise<MonthlyReviewResponse> {
  const { data } = await api.get('/api/legal/review/monthly', { params: { month } })
  const raw = unwrap<Record<string, unknown>>(data)

  // Normalize BE response → FE MonthlyReviewResponse
  // BE: task_metrics, by_legal_type, by_urgency, sla_metrics, blocker_metrics
  // FE: total_tasks, completion_rate, sla_compliance, avg_resolution_days, blocker_count, by_legal_type, by_urgency
  const taskMetrics = (raw.task_metrics as Record<string, number>) ?? {}
  const slaMetrics = (raw.sla_metrics as Record<string, number>) ?? {}
  const blockerMetrics = (raw.blocker_metrics as Record<string, number>) ?? {}

  // BE task_metrics uses {created, completed, in_progress, cancelled, not_started}
  // FE needs {total_tasks, completion_rate, ...} — derive from raw counts
  const created = taskMetrics.created ?? 0
  const completed = taskMetrics.completed ?? 0
  return {
    total_tasks: taskMetrics.total ?? created ?? (raw.total_tasks as number) ?? 0,
    completion_rate:
      taskMetrics.completion_rate ??
      (created > 0 ? Math.round((completed / created) * 100 * 10) / 10 : 0) ??
      (raw.completion_rate as number) ?? 0,
    sla_compliance: slaMetrics.percentage ?? (raw.sla_compliance as number) ?? 0,
    avg_resolution_days: taskMetrics.avg_resolution_days ?? (raw.avg_resolution_days as number) ?? 0,
    blocker_count: blockerMetrics.count ?? (raw.blocker_count as number) ?? 0,
    by_legal_type: (raw.by_legal_type as Record<string, number>) ?? {},
    by_urgency: (raw.by_urgency as Record<string, number>) ?? {},
  }
}

/** GET /api/legal/review/quarterly — Đối chiếu Voi Tổng */
export async function fetchQuarterlyReview(quarter: string): Promise<QuarterlyReviewResponse> {
  const { data } = await api.get('/api/legal/review/quarterly', { params: { q: quarter } })
  const raw = unwrap<Record<string, unknown>>(data)

  // Normalize BE response → FE QuarterlyReviewResponse
  // BE: vgt_goals[], quarterly_kpi, vgt_alignment, recommendations
  // FE: alignment[], blocker_patterns[]
  const vgtGoals = (raw.vgt_goals as Array<Record<string, unknown>>) ?? []
  const recommendations = (raw.recommendations as string[]) ?? []

  const alignment: QuarterlyReviewResponse['alignment'] = vgtGoals.map((g) => ({
    legal_group: (g.legal_group as string) ?? '',
    goal_count: (g.goal_count as number) ?? 0,
    actual_count: (g.actual_count as number) ?? 0,
    score: (g.alignment_score as number) ?? 0,
  }))

  // Convert recommendations to blocker_patterns format
  const blocker_patterns: QuarterlyReviewResponse['blocker_patterns'] = recommendations.map((r, i) => ({
    pattern: r,
    count: 1,
    suggestion: undefined,
  }))

  return { alignment, blocker_patterns }
}

// --- ARL CRUD ---

/** POST /api/legal/arl/import-csv — Bulk import */
export async function importARLCsv(file: File): Promise<ARLImportResponse> {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await api.post('/api/legal/arl/import-csv', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return unwrap<ARLImportResponse>(data)
}

/** GET /api/legal/arl/ — List ARL rules */
export async function fetchARLRules(group?: string): Promise<ARL[]> {
  const params = group ? { group } : {}
  const { data } = await api.get('/api/legal/arl/', { params })
  const result = unwrap<unknown>(data)
  return Array.isArray(result) ? result : []
}

/** POST /api/legal/arl/ — Create ARL rule */
export async function createARL(payload: Partial<ARL>): Promise<ARL> {
  const { data } = await api.post('/api/legal/arl/', payload)
  return unwrap<ARL>(data)
}

/** PUT /api/legal/arl/{id} — Update ARL rule */
export async function updateARL(arlId: string, payload: Partial<ARL>): Promise<ARL> {
  const { data } = await api.put(`/api/legal/arl/${arlId}`, payload)
  return unwrap<ARL>(data)
}

/** DELETE /api/legal/arl/{id} — Delete ARL rule */
export async function deleteARL(arlId: string): Promise<void> {
  await api.delete(`/api/legal/arl/${arlId}`)
}

// --- LF410 Queue endpoint ---

/** GET /api/legal/tsi/list — List LF410 tasks (Queue) */
export async function fetchTasks(params?: Record<string, string>): Promise<TSIExtended[]> {
  const { data } = await api.get('/api/legal/tsi/list', { params })
  const result = unwrap<unknown>(data)
  return Array.isArray(result) ? result : []
}

/** GET /api/legal/task/{id} — Task detail */
export async function fetchTaskDetail(tsiId: string): Promise<TSIExtended> {
  const { data } = await api.get(`/api/legal/task/${tsiId}`)
  return unwrap<TSIExtended>(data)
}

/** PUT /api/legal/task/{id} — Update task */
export async function updateTask(tsiId: string, payload: Partial<TSIExtended>): Promise<TSIExtended> {
  const { data } = await api.put(`/api/legal/task/${tsiId}`, payload)
  return unwrap<TSIExtended>(data)
}

/** GET /api/legal/task/{id} → extract events — Events for task */
export async function fetchEvents(tsiId: string): Promise<TSEV[]> {
  const { data } = await api.get(`/api/legal/task/${tsiId}`)
  const taskData = unwrap<Record<string, unknown>>(data)
  const events = taskData?.events
  return Array.isArray(events) ? events : []
}

/** GET /api/legal/emp/ — Employee list */
export async function fetchEmployees(): Promise<EMP[]> {
  const { data } = await api.get('/api/legal/emp/')
  const result = unwrap<unknown>(data)
  return Array.isArray(result) ? result : []
}

/** GET /api/legal/config/tst/ — Task types */
export async function fetchTST(level?: number): Promise<Array<{ tst_id: string; name: string; level: number }>> {
  const params = level ? { level } : {}
  const { data } = await api.get('/api/legal/config/tst/', { params })
  const result = unwrap<unknown>(data)
  if (!Array.isArray(result)) return []
  return result.map((t: any) => ({
    tst_id: t.tst_id,
    name: t.tst_name ?? t.name ?? '',
    level: t.tst_level ?? t.level ?? 0,
  }))
}

// --- VGT-01 Manager Triage ---

export interface TriageCard {
  tsi_id: string
  tsi_code: string
  title: string
  urgency_level: 'UT1' | 'UT2' | 'UT3'
  status: string
  due_date: string | null
  assigned_to: string | null
  pic_name: string
  days_remaining: number | null
  task_code: string
  triage_title: string
  urgency_note: string
  stakes_summary: string
  awaiting_approval_since: string | null
}

export interface BatchApproveResult {
  approved: string[]
  skipped: string[]
  failed: string[]
}

export interface VacationModeStatus {
  active: boolean
  until: string | null
  default_delegate_emp_id: string | null
}

/** GET /api/legal/manager/triage — COO triage queue */
export async function fetchTriageQueue(): Promise<TriageCard[]> {
  const { data } = await api.get('/api/legal/manager/triage')
  const result = unwrap<unknown>(data)
  return Array.isArray(result) ? result : []
}

/** POST /api/legal/manager/batch-approve — Batch approve tasks */
export async function batchApprove(tsiIds: string[], notes?: string): Promise<BatchApproveResult> {
  const { data } = await api.post('/api/legal/manager/batch-approve', { tsi_ids: tsiIds, notes })
  const raw = data as Record<string, unknown>
  const result = (raw?.data ?? raw) as Record<string, unknown>
  return {
    approved: (result.approved as string[]) ?? [],
    skipped: (result.skipped as string[]) ?? [],
    failed: (result.failed as string[]) ?? [],
  }
}

/** POST /api/legal/manager/tsi/{id}/delegate-approve — Delegate to Legal Manager */
export async function delegateApprove(tsiId: string, delegateTo: string, notes?: string): Promise<void> {
  await api.post(`/api/legal/manager/tsi/${tsiId}/delegate-approve`, { delegate_to: delegateTo, notes })
}

/** POST /api/legal/manager/tsi/{id}/extend-deadline — Extend deadline */
export async function extendDeadlineManager(tsiId: string, newDueDate: string, reason?: string): Promise<void> {
  await api.post(`/api/legal/manager/tsi/${tsiId}/extend-deadline`, { new_due_date: newDueDate, reason })
}

/** GET /api/legal/manager/system/vacation-mode */
export async function getVacationMode(): Promise<VacationModeStatus> {
  const { data } = await api.get('/api/legal/manager/system/vacation-mode')
  return unwrap<VacationModeStatus>(data)
}

/** POST /api/legal/manager/system/vacation-mode */
export async function setVacationMode(until: string | null): Promise<VacationModeStatus> {
  const { data } = await api.post('/api/legal/manager/system/vacation-mode', { until })
  return unwrap<VacationModeStatus>(data)
}

// --- Kanban Move ---

export interface KanbanMoveResult {
  ok: boolean
  tsi_id: string
  task_code: string
  old_status: string
  new_status: string
}

/** POST /api/legal/kanban/tsi/{id}/move — Move task to new Kanban column */
export async function kanbanMove(
  tsiId: string,
  newStatus: string,
  note?: string,
): Promise<KanbanMoveResult> {
  const { data } = await api.post(`/api/legal/kanban/tsi/${tsiId}/move`, {
    new_status: newStatus,
    note,
  })
  return unwrap<KanbanMoveResult>(data)
}
