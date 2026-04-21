// ============================================
// LF410 TypeScript Types & Enums
// Source: AP §1.2, §1.3, §1.4 + CLAUDE.md §2.2
// ============================================

// --- Enums ---

export enum UrgencyLevel {
  UT1 = 'UT1',
  UT2 = 'UT2',
  UT3 = 'UT3',
}

export enum ComplexityLevel {
  L1 = 'L1',
  L2 = 'L2',
  L3 = 'L3',
  L4 = 'L4',
}

export enum LegalType {
  A_ASSET = 'A_ASSET',
  E_ENTITY = 'E_ENTITY',
  L_LABOR = 'L_LABOR',
}

export enum RequestChannel {
  DISCORD = 'DISCORD',
  ZALO = 'ZALO',
  EMAIL = 'EMAIL',
  MEETING = 'MEETING',
  IN_PERSON = 'IN_PERSON',
  AUTO = 'AUTO',
}

export enum TaskStatus {
  NOT_START = 'NOT_START',
  IN_PROGRESS = 'IN_PROGRESS',
  WAITING_APPROVAL = 'WAITING_APPROVAL',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  ON_HOLD = 'ON_HOLD',
  ESCALATED = 'ESCALATED',
  REOPENED = 'REOPENED',
}

export enum EventType {
  // 8 existing
  CREATE = 'CREATE',
  UPLOAD = 'UPLOAD',
  VIEW = 'VIEW',
  UPDATE = 'UPDATE',
  COMMENT = 'COMMENT',
  APPROVE = 'APPROVE',
  REJECT = 'REJECT',
  REASSIGN = 'REASSIGN',
  // 14 new (LF410)
  REQUEST_RECEIVED = 'REQUEST_RECEIVED',
  TASK_INGESTED = 'TASK_INGESTED',
  AUTO_ASSIGNED = 'AUTO_ASSIGNED',
  MANAGER_REVIEWED = 'MANAGER_REVIEWED',
  ASSIGNMENT_SET = 'ASSIGNMENT_SET',
  STATUS_UPDATE = 'STATUS_UPDATE',
  BLOCKER_REPORTED = 'BLOCKER_REPORTED',
  ESCALATION_BOD = 'ESCALATION_BOD',
  DAILY_REVIEW = 'DAILY_REVIEW',
  COORDINATION_ACTION = 'COORDINATION_ACTION',
  WEEKLY_REPORT_SUBMITTED = 'WEEKLY_REPORT_SUBMITTED',
  DONE_CHECKLIST_PASS = 'DONE_CHECKLIST_PASS',
  MONTHLY_REVIEW = 'MONTHLY_REVIEW',
  QUARTERLY_ALIGNMENT = 'QUARTERLY_ALIGNMENT',
}

export enum ARLGroup {
  OVERRIDE = 'OVERRIDE',
  LF1xx = 'LF1xx',
  LF2xx = 'LF2xx',
  LF3xx = 'LF3xx',
}

export enum WRPStatus {
  DRAFT = 'DRAFT',
  SUBMITTED = 'SUBMITTED',
  REVIEWED = 'REVIEWED',
}

export enum VGTStatus {
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  DEFERRED = 'DEFERRED',
  CANCELLED = 'CANCELLED',
}

// --- Entity Interfaces ---

export interface TSIExtended {
  tsi_id: string
  title: string
  description?: string | null
  goal?: string | null
  tst_id: string
  status: TaskStatus
  created_at: string
  updated_at: string
  created_by?: string | null
  assigned_to?: string | null
  due_date?: string | null
  pic_name?: string | null
  todo_list?: TodoItem[] | null
  // +10 new fields (LF410)
  urgency_level: UrgencyLevel
  complexity_level: ComplexityLevel
  legal_type: LegalType
  request_channel: RequestChannel
  requested_by_external?: string | null
  main_supporter_id?: string | null
  drive_link?: string | null
  vendor_used?: string | null
  cancel_reason?: string | null
  task_code_display: string
  country?: string | null
}

export interface TodoItem {
  code: string
  description: string
  checked?: boolean
}

export interface TSEV {
  tsev_id: string
  tsi_id: string
  event_type: EventType | string
  event_data: Record<string, unknown> | null
  created_by: string
  created_at: string
  actor_name?: string
}

export interface ARL {
  arl_id: string
  arl_code: string
  arl_group: ARLGroup | string
  arl_name?: string
  priority_order: number
  country_scope: string | null
  keyword_match: string | null
  legal_type_match: LegalType | string | null  // AP §1.4.1: renamed, supports ANY
  tst_id_match?: string | null  // AP §1.4.1: filter by TaskType
  complexity_scope?: string | null  // AP §1.4.1: L1/L2 vs L3/L4 scoping
  default_pic_id: string
  default_pic_name?: string
  default_backup_id?: string | null  // AP §1.4.1: renamed from backup_pic_id
  default_backup_name?: string | null
  sla_hours: number
  sla_days_suffix?: string | null  // AP §1.4.1: display suffix
  sla_display?: string
  is_active: boolean
  description?: string | null
  example_tasks?: string | null  // AP §1.4.1: example task descriptions
}

export interface WRP {
  wrp_id: string
  wrp_code?: string  // AP §1.4.2: business code, format WRP-2026W15-EMP002
  emp_id: string
  emp_name?: string
  week_start: string
  week_end?: string  // AP §1.4.2: Sunday of week
  section_a_data: Record<string, number> | null
  section_b_data: TSIExtended[] | null
  section_c_data: TSIExtended[] | null
  section_d_data: TSIExtended[] | null
  section_e_data: string | null
  status: WRPStatus
  submitted_at: string | null
}

export interface PLG {
  plg_id: string
  urgency_code: UrgencyLevel
  urgency_name: string
  color: string
  review_frequency: string
}

export interface CLG {
  clg_id: string
  complexity_code: ComplexityLevel
  complexity_name: string
  description: string
}

export interface VGT {
  vgt_id: string
  vgt_code?: string  // AP §1.4.4: unique business code
  period_type: 'MONTHLY' | 'QUARTERLY'  // AP §1.4.4
  period_value: string  // e.g. "2026-Q2"
  legal_group: string  // e.g. LF1xx_PN
  goal_count: number
  actual_count: number
  alignment_score: number  // AP §1.4.4: min(100, actual/goal × 100)
  created_by?: string  // FK → EMP
  status: VGTStatus
  notes?: string | null
}

export interface EMP {
  emp_id: string
  emp_code: string
  emp_name: string
  role: string
  role_legal?: string
  empsec?: string
}

// --- API Request/Response Types ---

export interface IngestTaskPayload {
  title: string
  description?: string
  goal?: string
  tst_id: string
  legal_type: LegalType
  request_channel: RequestChannel
  requested_by_external?: string
  source: 'HUMAN' | 'BOT_DISCORD'
}

export interface IngestTaskResponse {
  tsi_id: string
  task_code_display: string
  status: TaskStatus
}

export interface AutoAssignResponse {
  pic_id: string
  pic_name: string
  default_backup_id?: string | null
  default_backup_name?: string | null
  matched_rule: string
  match_reason?: string
  sla_hours: number
  sla_display?: string
}

export interface AssignmentPayload {
  pic_id: string
  main_supporter_id?: string
  urgency_level: UrgencyLevel
  complexity_level: ComplexityLevel
  due_date: string
  todo_list?: TodoItem[]
}

export interface AssignmentResponse {
  tsi_id: string
  status: string
}

export interface StatusUpdatePayload {
  done_description: string
  next_step: string
  blocker?: string | null
}

export interface EscalatePayload {
  blocker_description: string
  escalation_target?: string
}

export interface DoneChecklistPayload {
  output_meets_goal: boolean
  requester_confirmed: boolean
  files_saved_drive: boolean
  drive_link_filled: boolean
  drive_link?: string
  follow_up_tasks_identified: boolean
  follow_up_tasks?: Array<{ title: string; tst_id?: string }>
}

export interface DoneResponse {
  tsi_id: string
  status: string
  follow_up_created?: string[]
}

export type CoordinateActionType = 'CHANGE_PIC' | 'ADD_SUPPORTER' | 'EXTEND_DEADLINE' | 'ESCALATE_BOD'

export interface CoordinatePayload {
  tsi_ids: string[]
  action_type: CoordinateActionType
  new_pic_id?: string
  new_supporter_id?: string
  new_deadline?: string
  extend_reason?: string
  escalation_reason?: string
}

export interface CoordinateResponse {
  success_count: number
  failure_count: number
  errors?: Array<{ tsi_id: string; error: string }>
}

export interface ARLImportResponse {
  imported: number
  skipped: number
  errors: Array<{ row: number; error: string }>
}

export interface DailyReviewResponse {
  ut1_tasks: TSIExtended[]
  deadline_tasks: TSIExtended[]
  overdue_tasks: TSIExtended[]
  blocker_tasks: Array<TSIExtended & { blocker_since?: string; blocker_days?: number }>
  workload: Array<{ emp_id: string; emp_name: string; task_count: number }>
}

export interface WeeklyDraftResponse {
  wrp_id: string
  week_start: string
  section_a: Record<string, Record<string, number>>
  section_b: TSIExtended[]
  section_c: TSIExtended[]
  section_d: TSIExtended[]
  section_e: string | null
  status: WRPStatus
}

export interface MonthlyReviewResponse {
  total_tasks: number
  completion_rate: number
  sla_compliance: number
  avg_resolution_days: number
  blocker_count: number
  by_legal_type: Record<string, number>
  by_urgency: Record<string, number>
}

export interface QuarterlyReviewResponse {
  alignment: Array<{
    legal_group: string
    goal_count: number
    actual_count: number
    score: number
  }>
  blocker_patterns: Array<{
    pattern: string
    count: number
    suggestion?: string
  }>
}
