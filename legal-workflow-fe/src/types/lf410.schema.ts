/**
 * Zod runtime validation schemas for critical LF410 API responses — AP §9.5.
 *
 * These schemas catch BE response shape drift at runtime,
 * complementing TypeScript compile-time type checking.
 */

import { z } from 'zod'

// --- IngestTaskResponse ---
export const IngestTaskResponseSchema = z.object({
  tsi_id: z.string(),
  task_code_display: z.string(),
  status: z.string(),
})

// --- AutoAssignResponse ---
export const AutoAssignResponseSchema = z.object({
  pic_id: z.string(),
  pic_name: z.string(),
  default_backup_id: z.string().nullable().optional(),
  default_backup_name: z.string().nullable().optional(),
  matched_rule: z.string(),
  match_reason: z.string().optional(),
  sla_hours: z.number(),
  sla_display: z.string().optional(),
})

// --- DailyReviewResponse ---
export const DailyReviewResponseSchema = z.object({
  ut1_tasks: z.array(z.object({ tsi_id: z.string(), title: z.string() }).passthrough()),
  deadline_tasks: z.array(z.object({ tsi_id: z.string(), title: z.string() }).passthrough()),
  overdue_tasks: z.array(z.object({ tsi_id: z.string(), title: z.string() }).passthrough()),
  blocker_tasks: z.array(z.object({ tsi_id: z.string(), title: z.string() }).passthrough()),
  workload: z.array(z.object({
    emp_id: z.string(),
    emp_name: z.string(),
    task_count: z.number(),
  })),
})

// --- MonthlyReviewResponse ---
export const MonthlyReviewResponseSchema = z.object({
  total_tasks: z.number(),
  completion_rate: z.number(),
  sla_compliance: z.number(),
  avg_resolution_days: z.number(),
  blocker_count: z.number(),
  by_legal_type: z.record(z.number()),
  by_urgency: z.record(z.number()),
})

// --- QuarterlyReviewResponse ---
export const QuarterlyReviewResponseSchema = z.object({
  alignment: z.array(z.object({
    legal_group: z.string(),
    goal_count: z.number(),
    actual_count: z.number(),
    score: z.number(),
  })),
  blocker_patterns: z.array(z.object({
    pattern: z.string(),
    count: z.number(),
    suggestion: z.string().optional(),
  })),
})

/**
 * Validate API response and log warning if shape doesn't match.
 * Does NOT throw — returns data as-is for graceful degradation.
 */
export function validateResponse<T>(schema: z.ZodType<T>, data: unknown, label: string): T {
  const result = schema.safeParse(data)
  if (!result.success) {
    console.warn(
      `[Zod] Response validation warning for ${label}:`,
      result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', ')
    )
  }
  return data as T
}
