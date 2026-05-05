/**
 * Template Registry — index of all PP/TOS templates
 * Selects the correct template based on app category + document type
 */

import type { DocSection } from './pp-general'
import { PP_GENERAL_SECTIONS, PP_GENERAL_META } from './pp-general'
import { PP_HEALTH_SECTIONS, PP_HEALTH_META } from './pp-health'
import { PP_DATING_AI_SECTIONS, PP_DATING_AI_META } from './pp-dating-ai'
import { TOS_GENERAL_SECTIONS, TOS_GENERAL_META } from './tos-general'
import { TOS_HEALTH_SECTIONS, TOS_HEALTH_META } from './tos-health'
import { TOS_FACE_DATA_AI_SECTIONS, TOS_FACE_DATA_AI_META } from './tos-face-data-ai'

export type { DocSection }
export type TemplateVariant = 'general' | 'health' | 'dating_ai' | 'face_data_ai'
export type DocType = 'privacy_policy' | 'terms_of_service'

export interface TemplateMeta {
  id: string
  label: string
  code: string
  variant: TemplateVariant
  docType: DocType
}

export interface TemplateDefinition {
  meta: TemplateMeta
  sections: DocSection[]
}

/* ── All templates ── */
const ALL_TEMPLATES: TemplateDefinition[] = [
  { meta: PP_GENERAL_META, sections: PP_GENERAL_SECTIONS },
  { meta: PP_HEALTH_META, sections: PP_HEALTH_SECTIONS },
  { meta: PP_DATING_AI_META, sections: PP_DATING_AI_SECTIONS },
  { meta: TOS_GENERAL_META, sections: TOS_GENERAL_SECTIONS },
  { meta: TOS_HEALTH_META, sections: TOS_HEALTH_SECTIONS },
  { meta: TOS_FACE_DATA_AI_META, sections: TOS_FACE_DATA_AI_SECTIONS },
]

/* ── Template selection logic (per confirmed rules) ── */
export function selectTemplate(docType: DocType, appCategory: TemplateVariant): TemplateDefinition {
  // Try exact match first
  const exact = ALL_TEMPLATES.find(t => t.meta.docType === docType && t.meta.variant === appCategory)
  if (exact) return exact

  // Fallback rules per confirmed mapping:
  // - AI Dating PP → PP Dating AI, TOS → TOS General (unless face-data behavior)
  // - Face-data AI PP → PP General, TOS → TOS Face-data AI
  // - Any unmatched → General
  const fallback = ALL_TEMPLATES.find(t => t.meta.docType === docType && t.meta.variant === 'general')
  return fallback || ALL_TEMPLATES[0]
}

/* ── List available templates ── */
export function getAvailableTemplates(): TemplateMeta[] {
  return ALL_TEMPLATES.map(t => t.meta)
}
