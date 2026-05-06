/**
 * Generation Engine — template-preserving document generation
 *
 * Rules:
 * 1. Select template based on app category + doc type
 * 2. Deep-clone template sections (never mutate originals)
 * 3. Replace {{placeholders}} with user input
 * 4. Format permissions per SOP: "This permission allows [app] to [action] in order to [purpose]"
 * 5. If special notes exist → detect target section → insert AI content into correct section
 * 6. Mark AI-enhanced sections internally
 * 7. Output structured document preserving section/heading/numbering exactly as template
 */

import type { DocSection, TemplateVariant, DocType, TemplateMeta } from '../templates/registry'
import { selectTemplate } from '../templates/registry'

/* ── Input schema ── */
export interface GenerationInput {
  storeName: string
  appName: string
  contactEmail: string
  platform: 'google_play' | 'apple_app_store' | 'both'
  appCategory: TemplateVariant
  permissions: { name: string; purpose: string }[]
  hasSubscription: boolean
  subscriptionDetails?: string
  ageRestriction: string
  additionalNotes: string
  userProvidedData?: { items: string; description: string }[]
  autoCollectedData?: { items: string; description: string }[]
  thirdPartyData?: { items: string; description: string }[]
}

/* ── Output document model ── */
export interface GeneratedSection {
  id: string
  heading: string
  level: 'document_title' | 'section' | 'subsection'
  content: string[]
  isAiInserted: boolean   // true if this section was added/extended by AI
}

export type GenerationStatus = 'generated' | 'ai_enhanced' | 'needs_legal_review' | 'in_review' | 'approved' | 'rejected' | 'finalized'

export interface GeneratedDocument {
  templateId: string
  templateLabel: string
  templateCode: string
  docType: DocType
  variant: TemplateVariant
  sections: GeneratedSection[]
  hasAiContent: boolean
  status: GenerationStatus
  generatedAt: string
  input: GenerationInput
  aiNotes?: string
}

/* ── Placeholder replacement ── */
function platformLabel(p: GenerationInput['platform']): string {
  if (p === 'google_play') return 'Google Play Store'
  if (p === 'apple_app_store') return 'Apple App Store'
  return 'Apple App Store/ Google Play Store'
}

function formatPermissions(appName: string, permissions: GenerationInput['permissions']): string {
  const valid = permissions.filter(p => p.name.trim())
  if (valid.length === 0) return ''
  return valid
    .map((p, i) => {
      const purpose = p.purpose.trim()
      const purposeClean = purpose
        ? (purpose.endsWith('.') ? purpose : purpose + '.')
        : 'perform its required functions.'
      return `Permission ${i + 1}: ${p.name.trim()}\nThis permission allows ${appName} to ${purposeClean}`
    })
    .join('\n\n')
}

function expandDataEntry(items: string, description: string, sectionType: 'user' | 'auto' | 'third'): string {
  const item = items.trim()
  const desc = description.trim()
  if (!item) return ''

  const verb = sectionType === 'auto' ? 'automatically collect'
             : sectionType === 'third' ? 'receive from third-party sources'
             : 'collect'

  if (desc) {
    const descClean = desc.endsWith('.') ? desc : desc + '.'
    return `- ${item}: ${descClean} This data is ${sectionType === 'auto' ? 'automatically collected' : sectionType === 'third' ? 'obtained from third parties' : 'collected'} when you use our services.`
  }

  return `- ${item}: We ${verb} this information as part of providing our services.`
}

function formatDataSection(
  entries: { items: string; description: string }[] | undefined,
  sectionType: 'user' | 'auto' | 'third' = 'user'
): string {
  if (!entries || entries.length === 0) return ''
  const lines = entries
    .filter(e => e.items.trim())  // skip empty rows
    .map(e => expandDataEntry(e.items, e.description, sectionType))
    .filter(Boolean)
  return lines.join('\n')
}

function fillText(text: string, input: GenerationInput): string {
  let r = text
  r = r.replace(/\{\{STORE_NAME\}\}/g, input.storeName || '[STORE NAME]')
  r = r.replace(/\{\{APP_NAME\}\}/g, input.appName || '[App name]')
  r = r.replace(/\{\{CONTACT_EMAIL\}\}/g, input.contactEmail || '[Contact Email]')
  r = r.replace(/\{\{PLATFORM\}\}/g, platformLabel(input.platform))
  r = r.replace(/\{\{PERMISSIONS_BLOCK\}\}/g, formatPermissions(input.appName, input.permissions))
  r = r.replace(/\{\{USER_PROVIDED_DATA\}\}/g,
    formatDataSection(input.userProvidedData, 'user') || ''
  )
  r = r.replace(/\{\{AUTO_COLLECTED_DATA\}\}/g,
    formatDataSection(input.autoCollectedData, 'auto') || ''
  )
  r = r.replace(/\{\{THIRD_PARTY_DATA\}\}/g,
    formatDataSection(input.thirdPartyData, 'third') || ''
  )
  return r
}

/* ── AI enhancement detection ── */
interface AiInsertion { targetSectionId: string; content: string[] }

function detectAiInsertions(input: GenerationInput, sections: DocSection[]): AiInsertion[] {
  if (!input.additionalNotes.trim()) return []

  const notes = input.additionalNotes.toLowerCase()
  const original = input.additionalNotes
  const insertions: AiInsertion[] = []
  const sectionIds = sections.map(s => s.id)

  // Map keywords to likely target sections
  const rules: [string[], string][] = [
    [['camera', 'microphone', 'location', 'permission', 'quyền'], 'section-4'], // permissions section
    [['subscription', 'thanh toán', 'payment', 'refund', 'hoàn tiền'], 'section-10'], // subscription
    [['health', 'sức khỏe', 'medical', 'y tế'], 'section-1'], // health disclaimer
    [['dating', 'ai chat', 'companion', '18+', 'adult', 'romantic'], 'section-2'], // consent/usage
    [['face', 'photo', 'image', 'biometric', 'ảnh', 'ai gen'], 'section-5'], // security/data
    [['ugc', 'nội dung người dùng', 'user content'], 'section-7'], // prohibited
    [['gdpr', 'eu', 'châu âu'], 'section-6'], // access/rights
    [['tuổi', 'age', 'minor', 'trẻ em'], 'section-7'], // minors
  ]

  let matched = false
  for (const [keywords, targetId] of rules) {
    if (keywords.some(kw => notes.includes(kw))) {
      const actualTarget = sectionIds.includes(targetId) ? targetId : sectionIds[Math.floor(sectionIds.length / 2)]
      insertions.push({
        targetSectionId: actualTarget,
        content: [
          `[Nội dung bổ sung theo yêu cầu đặc biệt]`,
          `Dựa trên yêu cầu: "${original}"`,
          `Điều khoản bổ sung này được tạo để đảm bảo đầy đủ pháp lý cho trường hợp cụ thể của ứng dụng. Nội dung này cần được Legal team xem xét và phê duyệt trước khi áp dụng.`,
        ],
      })
      matched = true
      break // only one insertion per note to avoid over-insertion
    }
  }

  if (!matched) {
    // Fallback: insert into the section before Contact
    const contactIdx = sectionIds.findIndex(id => id.includes('contact') || id === sectionIds[sectionIds.length - 1])
    const targetId = sectionIds[Math.max(0, contactIdx - 1)]
    insertions.push({
      targetSectionId: targetId,
      content: [
        `[Yêu cầu bổ sung đặc biệt]`,
        `"${original}"`,
        `Cần Legal team xem xét và chỉnh sửa nội dung phù hợp trước khi áp dụng.`,
      ],
    })
  }

  return insertions
}

/* ── Main generation function ── */
export function generateDocument(docType: DocType, input: GenerationInput): GeneratedDocument | null {
  const tmpl = selectTemplate(docType, input.appCategory)
  if (!tmpl) return null

  const aiInsertions = detectAiInsertions(input, tmpl.sections)
  const aiTargetIds = new Set(aiInsertions.map(a => a.targetSectionId))

  // Build output sections — deep copy + fill placeholders
  const outputSections: GeneratedSection[] = tmpl.sections.map(section => {
    const filledContent = section.content.map(p => fillText(p, input))

    // If this section is an AI target, append AI content
    const aiForSection = aiInsertions.filter(a => a.targetSectionId === section.id)
    if (aiForSection.length > 0) {
      for (const ai of aiForSection) {
        filledContent.push('', ...ai.content)
      }
    }

    return {
      id: section.id,
      heading: section.heading,
      level: section.level,
      content: filledContent,
      isAiInserted: aiTargetIds.has(section.id),
    }
  })

  const hasAi = aiInsertions.length > 0

  // Split any content item containing \n into separate paragraphs
  const processedSections: GeneratedSection[] = outputSections.map(section => ({
    ...section,
    content: section.content.flatMap(paragraph => {
      if (!paragraph || !paragraph.trim()) return []
      // First split on double newline (between permissions)
      const doubleNewlineParts = paragraph.split('\n\n').filter(p => p.trim())
      if (doubleNewlineParts.length > 1) {
        // Each part may still have \n inside (permission name + sentence)
        // Keep them as-is, they will render as a block
        return doubleNewlineParts
      }
      return [paragraph]
    })
  }))

  // Remove subsections where the data placeholder was empty
  // (content only has intro sentence, no bullet points starting with "- ")
  const filteredSections = processedSections.filter(section => {
    const hasBullets = section.content.some(c => c.trim().startsWith('-'))
    const hasPermissions = section.content.some(c => c.includes('Permission '))
    const isDataSubsection = [
      'section-1-1', 'section-1-2', 'section-1-3',  // pp-general
      'section-3-1', 'section-3-2', 'section-3-3',  // pp-health
    ].includes(section.id)
    const isPermissionSection = section.id === 'section-4' || section.id === 'section-6'

    if (isDataSubsection) {
      return hasBullets  // keep only if has actual data bullets
    }
    if (isPermissionSection) {
      return hasPermissions || hasBullets  // keep only if has permissions
    }
    return true  // keep all other sections
  })

  return {
    templateId: tmpl.meta.id,
    templateLabel: tmpl.meta.label,
    templateCode: tmpl.meta.code,
    docType,
    variant: tmpl.meta.variant,
    sections: filteredSections,
    hasAiContent: hasAi,
    status: hasAi ? 'needs_legal_review' : 'generated',
    generatedAt: new Date().toISOString(),
    input,
    aiNotes: hasAi ? input.additionalNotes : undefined,
  }
}

/* ── Export: plain text (preserving structure) ── */
export function documentToPlainText(doc: GeneratedDocument): string {
  const lines: string[] = []

  for (const section of doc.sections) {
    // Heading
    if (section.level === 'document_title') {
      lines.push(section.heading, '')
    } else if (section.level === 'section') {
      lines.push('', section.heading, '')
    } else {
      lines.push(`   ${section.heading}`, '')
    }

    // Content paragraphs
    for (const p of section.content) {
      if (p.startsWith('- ')) {
        lines.push(`   ${p}`)
      } else {
        lines.push(p)
      }
    }
  }

  lines.push('', '', doc.templateCode)
  return lines.join('\n')
}

/* ── Status config ── */
export const GENERATION_STATUS_CONFIG: Record<GenerationStatus, { label: string; color: string; bg: string; dot: string }> = {
  generated:          { label: 'Đã tạo',             color: '#3E63DD', bg: '#E0E8FF', dot: '#3B82F6' },
  ai_enhanced:        { label: 'AI đã bổ sung',      color: '#7C3AED', bg: '#EDE9FE', dot: '#8B5CF6' },
  needs_legal_review: { label: 'Cần Legal review',   color: '#E5A000', bg: '#FFF0D1', dot: '#F59E0B' },
  in_review:          { label: 'Đang review',        color: '#3E63DD', bg: '#E0E8FF', dot: '#3B82F6' },
  approved:           { label: 'Đã duyệt',           color: '#30A46C', bg: '#DDF3E4', dot: '#22C55E' },
  rejected:           { label: 'Cần chỉnh sửa',      color: '#E5484D', bg: '#FFE5E5', dot: '#EF4444' },
  finalized:          { label: 'Hoàn tất',            color: '#166534', bg: '#DCFCE7', dot: '#16A34A' },
}

/* ── Status transitions ── */
export function canTransitionStatus(from: GenerationStatus, to: GenerationStatus): boolean {
  const allowed: Record<GenerationStatus, GenerationStatus[]> = {
    generated: ['finalized', 'needs_legal_review'],
    ai_enhanced: ['needs_legal_review'],
    needs_legal_review: ['in_review'],
    in_review: ['approved', 'rejected'],
    approved: ['finalized'],
    rejected: ['generated'],
    finalized: [],
  }
  return allowed[from]?.includes(to) ?? false
}

/* ── Re-export types for convenience ── */
export type { DocType, TemplateVariant, TemplateMeta }
