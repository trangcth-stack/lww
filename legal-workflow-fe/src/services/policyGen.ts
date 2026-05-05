/**
 * Privacy Policy & Terms of Service Generation Engine
 *
 * Architecture:
 * 1. Templates — structured document with sections
 * 2. Field mapping — user input → template placeholders
 * 3. AI enhancement detection — checks if additional notes need AI generation
 * 4. Section-level insertion — AI content goes into the correct section
 * 5. Review trigger — marks output as AI-enhanced if extra content added
 */

/* ── Status model ── */
export type DocStatus =
  | 'draft'
  | 'generated'
  | 'ai_enhanced'
  | 'needs_legal_review'
  | 'in_review'
  | 'approved'
  | 'rejected'
  | 'finalized'

export const DOC_STATUS_CONFIG: Record<DocStatus, { label: string; color: string; bg: string; dot: string }> = {
  draft:              { label: 'Bản nháp',           color: '#60646C', bg: '#F0F0F3', dot: '#8B8D98' },
  generated:          { label: 'Đã tạo',             color: '#1E40AF', bg: '#DBEAFE', dot: '#3E63DD' },
  ai_enhanced:        { label: 'AI đã bổ sung',      color: '#7C3AED', bg: '#EDE9FE', dot: '#8B5CF6' },
  needs_legal_review: { label: 'Cần Legal review',   color: '#E5A000', bg: '#FFF0D1', dot: '#F59E0B' },
  in_review:          { label: 'Đang review',        color: '#3E63DD', bg: '#E0E8FF', dot: '#3B82F6' },
  approved:           { label: 'Đã duyệt',           color: '#30A46C', bg: '#DDF3E4', dot: '#22C55E' },
  rejected:           { label: 'Cần chỉnh sửa',      color: '#E5484D', bg: '#FFE5E5', dot: '#EF4444' },
  finalized:          { label: 'Hoàn tất',            color: '#166534', bg: '#DCFCE7', dot: '#16A34A' },
}

/* ── Document types ── */
export type DocType = 'privacy_policy' | 'terms_of_service' | 'both'

/* ── Input schema ── */
export interface PolicyInput {
  // Basic
  appName: string
  companyName: string
  companyEmail: string
  appCategory: string // health, dating, ai_gen, other
  platform: 'ios' | 'android' | 'both'

  // Data & Permissions
  dataCollected: string[]  // e.g. ['email', 'location', 'camera', 'health_data']
  thirdPartyServices: string[] // e.g. ['Firebase', 'Admob', 'Facebook SDK']
  sensitivePermissions: string[] // e.g. ['camera', 'microphone', 'location', 'contacts']

  // Subscription (for TOS)
  hasSubscription: boolean
  subscriptionDetails?: string
  paymentMethods?: string
  refundPolicy?: string

  // Restrictions
  ageRestriction: string // '13+', '18+', 'none'
  geoRestrictions?: string
  prohibitedBehaviors?: string

  // Region/Jurisdiction
  gdprCompliance: boolean
  ccpaCompliance: boolean

  // Additional notes — triggers AI enhancement
  additionalNotes: string
}

/* ── Template section ── */
export interface TemplateSection {
  id: string
  title: string
  content: string      // template text with {{placeholders}}
  aiContent?: string   // AI-generated addition (if any)
  isAiEnhanced: boolean
}

/* ── Generated document ── */
export interface GeneratedDocument {
  type: 'privacy_policy' | 'terms_of_service'
  status: DocStatus
  sections: TemplateSection[]
  hasAiContent: boolean
  generatedAt: string
  reviewNote?: string
  reviewedBy?: string
  input: PolicyInput
}

/* ── PP Template ── */
const PP_TEMPLATE: Omit<TemplateSection, 'aiContent' | 'isAiEnhanced'>[] = [
  {
    id: 'intro',
    title: 'Giới thiệu',
    content: '{{companyName}} ("chúng tôi") vận hành ứng dụng {{appName}}. Chính sách bảo mật này giải thích cách chúng tôi thu thập, sử dụng và bảo vệ thông tin cá nhân của bạn khi sử dụng ứng dụng.',
  },
  {
    id: 'data_collection',
    title: 'Dữ liệu thu thập',
    content: 'Chúng tôi thu thập các loại dữ liệu sau: {{dataCollected}}. Dữ liệu được thu thập nhằm mục đích cung cấp và cải thiện dịch vụ.',
  },
  {
    id: 'permissions',
    title: 'Quyền truy cập thiết bị',
    content: 'Ứng dụng yêu cầu các quyền sau: {{sensitivePermissions}}. Mỗi quyền được sử dụng theo nguyên tắc: "This permission allows {{appName}} to [specific action] in order to [clear user benefit]".',
  },
  {
    id: 'third_party',
    title: 'Chia sẻ với bên thứ ba',
    content: 'Ứng dụng sử dụng các dịch vụ bên thứ ba: {{thirdPartyServices}}. Mỗi dịch vụ có chính sách bảo mật riêng và chỉ nhận dữ liệu cần thiết cho mục đích đã khai báo.',
  },
  {
    id: 'user_rights',
    title: 'Quyền người dùng',
    content: 'Bạn có quyền: truy cập, chỉnh sửa, xóa dữ liệu cá nhân; rút lại consent bất cứ lúc nào; yêu cầu xuất dữ liệu. Liên hệ {{companyEmail}} để thực hiện.',
  },
  {
    id: 'gdpr',
    title: 'Tuân thủ GDPR',
    content: '{{gdprSection}}',
  },
  {
    id: 'ccpa',
    title: 'Tuân thủ CCPA',
    content: '{{ccpaSection}}',
  },
  {
    id: 'security',
    title: 'Bảo mật dữ liệu',
    content: 'Chúng tôi áp dụng các biện pháp bảo mật: mã hóa dữ liệu truyền tải (TLS), lưu trữ an toàn, kiểm soát truy cập nội bộ, và đánh giá bảo mật định kỳ.',
  },
  {
    id: 'contact',
    title: 'Liên hệ',
    content: 'Mọi thắc mắc về chính sách bảo mật, vui lòng liên hệ: {{companyEmail}}.',
  },
]

/* ── TOS Template ── */
const TOS_TEMPLATE: Omit<TemplateSection, 'aiContent' | 'isAiEnhanced'>[] = [
  {
    id: 'intro',
    title: 'Điều khoản chung',
    content: 'Chào mừng bạn đến với {{appName}} của {{companyName}}. Bằng việc sử dụng ứng dụng, bạn đồng ý tuân thủ các điều khoản dưới đây.',
  },
  {
    id: 'ip',
    title: 'Sở hữu trí tuệ',
    content: 'Toàn bộ nội dung, thiết kế, mã nguồn và thương hiệu trong ứng dụng thuộc quyền sở hữu của {{companyName}}. Nghiêm cấm sao chép, phân phối lại mà không có sự đồng ý bằng văn bản.',
  },
  {
    id: 'subscription',
    title: 'Thanh toán & Subscription',
    content: '{{subscriptionSection}}',
  },
  {
    id: 'prohibited',
    title: 'Hành vi bị cấm',
    content: '{{prohibitedBehaviors}}',
  },
  {
    id: 'age',
    title: 'Giới hạn độ tuổi',
    content: 'Ứng dụng yêu cầu người dùng đủ {{ageRestriction}} tuổi. Nếu bạn chưa đủ tuổi, vui lòng không sử dụng ứng dụng.',
  },
  {
    id: 'limitation',
    title: 'Giới hạn trách nhiệm',
    content: '{{companyName}} không chịu trách nhiệm về thiệt hại gián tiếp, ngẫu nhiên phát sinh từ việc sử dụng ứng dụng. Trách nhiệm tối đa giới hạn ở mức phí đã thanh toán trong 12 tháng gần nhất.',
  },
  {
    id: 'termination',
    title: 'Chấm dứt',
    content: 'Chúng tôi có quyền tạm ngưng hoặc chấm dứt tài khoản nếu phát hiện vi phạm điều khoản. Bạn có thể ngưng sử dụng bất cứ lúc nào.',
  },
  {
    id: 'governing_law',
    title: 'Luật áp dụng',
    content: 'Điều khoản này được điều chỉnh bởi pháp luật Việt Nam. Mọi tranh chấp sẽ được giải quyết tại Tòa án có thẩm quyền tại TP. Hồ Chí Minh.',
  },
  {
    id: 'contact',
    title: 'Liên hệ',
    content: 'Mọi thắc mắc về điều khoản sử dụng, vui lòng liên hệ: {{companyEmail}}.',
  },
]

/* ── Generation logic ── */
function fillTemplate(template: string, input: PolicyInput): string {
  let result = template
  result = result.replace(/\{\{appName\}\}/g, input.appName || '[Tên app]')
  result = result.replace(/\{\{companyName\}\}/g, input.companyName || '[Tên công ty]')
  result = result.replace(/\{\{companyEmail\}\}/g, input.companyEmail || '[Email]')
  result = result.replace(/\{\{dataCollected\}\}/g, input.dataCollected.join(', ') || 'chưa khai báo')
  result = result.replace(/\{\{sensitivePermissions\}\}/g, input.sensitivePermissions.join(', ') || 'không có')
  result = result.replace(/\{\{thirdPartyServices\}\}/g, input.thirdPartyServices.join(', ') || 'không có')
  result = result.replace(/\{\{ageRestriction\}\}/g, input.ageRestriction || '13+')
  result = result.replace(/\{\{prohibitedBehaviors\}\}/g, input.prohibitedBehaviors || 'Spam, hack, nội dung vi phạm pháp luật, quấy rối người dùng khác.')

  // GDPR section
  if (input.gdprCompliance) {
    result = result.replace(/\{\{gdprSection\}\}/g, `Nếu bạn ở Khu vực Kinh tế Châu Âu (EEA), bạn có các quyền theo GDPR: quyền truy cập, chỉnh sửa, xóa, hạn chế xử lý, và di chuyển dữ liệu. Cơ sở pháp lý: consent hoặc legitimate interest. Liên hệ DPO: ${input.companyEmail}.`)
  } else {
    result = result.replace(/\{\{gdprSection\}\}/g, 'Ứng dụng hiện không hướng đến người dùng tại EEA.')
  }

  // CCPA section
  if (input.ccpaCompliance) {
    result = result.replace(/\{\{ccpaSection\}\}/g, `Nếu bạn là cư dân California, bạn có quyền: biết dữ liệu nào được thu thập, yêu cầu xóa, và opt-out khỏi việc bán dữ liệu. Chúng tôi KHÔNG bán dữ liệu cá nhân.`)
  } else {
    result = result.replace(/\{\{ccpaSection\}\}/g, 'Ứng dụng hiện không hướng đến người dùng tại California.')
  }

  // Subscription section
  if (input.hasSubscription) {
    result = result.replace(/\{\{subscriptionSection\}\}/g, `${input.appName} cung cấp gói subscription. ${input.subscriptionDetails || ''} Phương thức thanh toán: ${input.paymentMethods || 'in-app purchase'}. Chính sách hoàn tiền: ${input.refundPolicy || 'theo quy định của App Store/Google Play'}.`)
  } else {
    result = result.replace(/\{\{subscriptionSection\}\}/g, 'Ứng dụng hiện không có gói subscription trả phí.')
  }

  return result
}

/* ── AI enhancement detection ── */
function detectAiEnhancement(input: PolicyInput): { needed: boolean; targetSections: string[]; prompt: string } {
  if (!input.additionalNotes.trim()) {
    return { needed: false, targetSections: [], prompt: '' }
  }

  const notes = input.additionalNotes.toLowerCase()
  const targets: string[] = []

  // Detect which sections the notes relate to
  if (notes.includes('camera') || notes.includes('microphone') || notes.includes('location') || notes.includes('permission') || notes.includes('quyền')) {
    targets.push('permissions')
  }
  if (notes.includes('subscription') || notes.includes('thanh toán') || notes.includes('payment') || notes.includes('refund') || notes.includes('hoàn tiền')) {
    targets.push('subscription')
  }
  if (notes.includes('ugc') || notes.includes('nội dung') || notes.includes('content') || notes.includes('user generated')) {
    targets.push('prohibited')
  }
  if (notes.includes('tuổi') || notes.includes('age') || notes.includes('minor') || notes.includes('trẻ em')) {
    targets.push('age')
  }
  if (notes.includes('gdpr') || notes.includes('eu') || notes.includes('châu âu')) {
    targets.push('gdpr')
  }
  if (notes.includes('ccpa') || notes.includes('california')) {
    targets.push('ccpa')
  }

  // If no specific section detected, add to a general section
  if (targets.length === 0) {
    targets.push('user_rights')
  }

  return {
    needed: true,
    targetSections: targets,
    prompt: input.additionalNotes,
  }
}

/* ── Simulated AI content generation ── */
function generateAiContent(notes: string, _sectionId: string): string {
  // In production, this would call an actual AI API
  // For now, wrap the user's notes into a properly formatted legal clause
  return `[Nội dung AI bổ sung] Dựa trên yêu cầu đặc biệt: "${notes}" — Điều khoản này được bổ sung để đảm bảo tính đầy đủ pháp lý cho trường hợp cụ thể của ứng dụng. Nội dung cần Legal team xác nhận trước khi áp dụng.`
}

/* ── Main generation function ── */
export function generateDocuments(input: PolicyInput, docType: DocType): GeneratedDocument[] {
  const results: GeneratedDocument[] = []
  const aiCheck = detectAiEnhancement(input)

  const generateOne = (type: 'privacy_policy' | 'terms_of_service', templateDef: typeof PP_TEMPLATE) => {
    const sections: TemplateSection[] = templateDef.map(tmpl => {
      const filled = fillTemplate(tmpl.content, input)
      const isTarget = aiCheck.needed && aiCheck.targetSections.includes(tmpl.id)
      return {
        id: tmpl.id,
        title: tmpl.title,
        content: filled,
        aiContent: isTarget ? generateAiContent(aiCheck.prompt, tmpl.id) : undefined,
        isAiEnhanced: isTarget,
      }
    })

    const hasAi = sections.some(s => s.isAiEnhanced)

    results.push({
      type,
      status: hasAi ? 'needs_legal_review' : 'generated',
      sections,
      hasAiContent: hasAi,
      generatedAt: new Date().toISOString(),
      input,
    })
  }

  if (docType === 'privacy_policy' || docType === 'both') {
    generateOne('privacy_policy', PP_TEMPLATE)
  }
  if (docType === 'terms_of_service' || docType === 'both') {
    generateOne('terms_of_service', TOS_TEMPLATE)
  }

  return results
}

/* ── Workflow state transitions ── */
export function canTransition(from: DocStatus, to: DocStatus): boolean {
  const allowed: Record<DocStatus, DocStatus[]> = {
    draft: ['generated'],
    generated: ['finalized', 'needs_legal_review'],
    ai_enhanced: ['needs_legal_review'],
    needs_legal_review: ['in_review'],
    in_review: ['approved', 'rejected'],
    approved: ['finalized'],
    rejected: ['draft', 'generated'],
    finalized: [],
  }
  return allowed[from]?.includes(to) ?? false
}
