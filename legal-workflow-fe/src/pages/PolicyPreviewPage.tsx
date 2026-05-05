import { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useHeader } from '../components/layout/AppLayout'
import type { GeneratedDocument, GenerationStatus } from '../services/generation/engine'
import { GENERATION_STATUS_CONFIG, canTransitionStatus, documentToPlainText } from '../services/generation/engine'

function StatusBadge({ status }: { status: GenerationStatus }) {
  const s = GENERATION_STATUS_CONFIG[status]
  return (
    <span className="inline-flex items-center h-7 px-3 rounded-full text-[12px] font-semibold whitespace-nowrap" style={{ background: s.bg, color: s.color, gap: 6 }}>
      <span className="w-[6px] h-[6px] rounded-full shrink-0" style={{ background: s.dot }} />
      {s.label}
    </span>
  )
}

export function PolicyPreviewPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { setHeader } = useHeader()
  const docs: GeneratedDocument[] = location.state?.docs || []
  const [activeDoc, setActiveDoc] = useState(0)
  const [statuses, setStatuses] = useState<GenerationStatus[]>(docs.map(d => d.status))
  const [reviewNote, setReviewNote] = useState('')

  useEffect(() => { setHeader('Kết quả tạo tài liệu', 'Preview và quản lý trạng thái tài liệu pháp lý') }, [setHeader])

  if (docs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64" style={{ gap: 16 }}>
        <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{ background: '#EEEDFC' }}>
          <svg className="w-7 h-7" style={{ color: '#5B5BD6' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>
        </div>
        <p className="text-[15px] font-medium" style={{ color: '#1C2024' }}>Không có tài liệu nào được tạo</p>
        <p className="text-[13px]" style={{ color: '#8B8D98' }}>Vui lòng tạo yêu cầu Privacy Policy hoặc Terms of Service trước</p>
        <button onClick={() => navigate('/legal/tasks/new')} className="mt-2 h-9 px-4 rounded-lg text-[13px] font-medium text-white" style={{ background: '#5B5BD6' }}>
          Tạo yêu cầu mới
        </button>
      </div>
    )
  }

  const doc = docs[activeDoc]
  const currentStatus = statuses[activeDoc]

  const updateStatus = (to: GenerationStatus) => {
    if (canTransitionStatus(currentStatus, to)) {
      const next = [...statuses]; next[activeDoc] = to; setStatuses(next)
    }
  }

  const nextSteps: { to: GenerationStatus; label: string; primary: boolean }[] = []
  if (canTransitionStatus(currentStatus, 'needs_legal_review')) nextSteps.push({ to: 'needs_legal_review', label: 'Gửi Legal review', primary: true })
  if (canTransitionStatus(currentStatus, 'in_review')) nextSteps.push({ to: 'in_review', label: 'Bắt đầu review', primary: true })
  if (canTransitionStatus(currentStatus, 'approved')) nextSteps.push({ to: 'approved', label: 'Phê duyệt', primary: true })
  if (canTransitionStatus(currentStatus, 'rejected')) nextSteps.push({ to: 'rejected', label: 'Yêu cầu chỉnh sửa', primary: false })
  if (canTransitionStatus(currentStatus, 'finalized')) nextSteps.push({ to: 'finalized', label: 'Hoàn tất & Xuất bản', primary: true })
  if (canTransitionStatus(currentStatus, 'generated')) nextSteps.push({ to: 'generated', label: 'Tạo lại', primary: false })

  const handleExportText = () => {
    const text = documentToPlainText(doc)
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url; a.download = `${doc.docType === 'privacy_policy' ? 'Privacy_Policy' : 'Terms_of_Service'}.txt`; a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto' }}>
      {/* Doc tabs */}
      {docs.length > 1 && (
        <div className="flex mb-5" style={{ gap: 8 }}>
          {docs.map((d, i) => (
            <button key={i} onClick={() => setActiveDoc(i)}
              className="px-4 py-2 rounded-lg text-[13px] font-medium"
              style={{ background: activeDoc === i ? '#EEEDFC' : '#FFF', color: activeDoc === i ? '#5B5BD6' : '#60646C', border: `1px solid ${activeDoc === i ? '#5B5BD6' : '#E8E8EC'}` }}>
              {d.docType === 'privacy_policy' ? 'Privacy Policy' : 'Terms of Service'}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-[1fr_280px]" style={{ gap: 20 }}>
        {/* Left: Document preview — preserving template structure */}
        <div className="bg-white rounded-2xl" style={{ border: '1px solid #E8E8EC', padding: '36px 40px', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-[18px] font-bold" style={{ color: '#1C2024' }}>
                {doc.docType === 'privacy_policy' ? 'PRIVACY POLICY' : 'TERM OF USE'}
              </h2>
              <p className="text-[11px] mt-1" style={{ color: '#8B8D98' }}>Template: {doc.templateLabel} ({doc.templateCode})</p>
            </div>
            <StatusBadge status={currentStatus} />
          </div>

          {doc.hasAiContent && (
            <div className="flex items-start mb-6 p-4 rounded-xl" style={{ background: '#EEEDFC', gap: 10 }}>
              <svg className="w-5 h-5 shrink-0 mt-0.5" style={{ color: '#5B5BD6' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" /></svg>
              <div>
                <p className="text-[13px] font-semibold" style={{ color: '#5B5BD6' }}>Tài liệu có nội dung AI bổ sung</p>
                <p className="text-[12px] mt-1" style={{ color: '#60646C' }}>Cần Legal team xác nhận trước khi sử dụng.</p>
              </div>
            </div>
          )}

          {/* Render sections — using the new GeneratedSection model (id, heading, level, content[]) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {doc.sections.map(section => (
              <div key={section.id} style={section.isAiInserted ? { background: '#FAFAFF', border: '1px solid #E8E8F4', borderLeft: '3px solid #7C3AED', borderRadius: 8, padding: '12px 16px' } : {}}>
                {/* Section heading */}
                {section.level === 'document_title' ? (
                  <h2 className="text-[16px] font-bold mb-3" style={{ color: '#1C2024' }}>{section.heading}</h2>
                ) : section.level === 'section' ? (
                  <div className="flex items-center mb-2" style={{ gap: 8 }}>
                    <h3 className="text-[14px] font-bold" style={{ color: '#1C2024' }}>{section.heading}</h3>
                    {section.isAiInserted && (
                      <span className="inline-flex items-center h-5 px-2 rounded text-[10px] font-semibold" style={{ background: '#EDE9FE', color: '#7C3AED', gap: 3 }}>AI</span>
                    )}
                  </div>
                ) : (
                  <p className="text-[13px] font-semibold mb-1.5" style={{ color: '#374151' }}>{section.heading}</p>
                )}

                {/* Content paragraphs */}
                {section.content.map((paragraph, pi) => {
                  if (!paragraph.trim()) return null
                  if (paragraph.startsWith('- ')) {
                    return <p key={pi} className="text-[13px] leading-relaxed pl-4" style={{ color: '#374151' }}>{paragraph}</p>
                  }
                  if (paragraph.startsWith('[Nội dung bổ sung') || paragraph.startsWith('[Yêu cầu bổ sung')) {
                    return <p key={pi} className="text-[13px] leading-relaxed font-medium" style={{ color: '#7C3AED' }}>{paragraph}</p>
                  }
                  return <p key={pi} className="text-[13px] leading-relaxed mb-1.5" style={{ color: '#374151' }}>{paragraph}</p>
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Right sidebar: Status + actions + export */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="bg-white rounded-2xl" style={{ border: '1px solid #E8E8EC', padding: '20px' }}>
            <p className="text-[12px] font-semibold mb-3" style={{ color: '#8B8D98' }}>Trạng thái</p>
            <StatusBadge status={currentStatus} />
            <div className="mt-4 space-y-2.5 text-[13px]">
              <div><span style={{ color: '#8B8D98' }}>Template:</span> <span style={{ color: '#1C2024' }}>{doc.templateLabel}</span></div>
              <div><span style={{ color: '#8B8D98' }}>Tạo lúc:</span> <span style={{ color: '#1C2024' }}>{new Date(doc.generatedAt).toLocaleString('vi-VN')}</span></div>
              <div><span style={{ color: '#8B8D98' }}>AI bổ sung:</span> <span style={{ color: doc.hasAiContent ? '#7C3AED' : '#30A46C' }}>{doc.hasAiContent ? 'Có' : 'Không'}</span></div>
            </div>
          </div>

          {nextSteps.length > 0 && (
            <div className="bg-white rounded-2xl" style={{ border: '1px solid #E8E8EC', padding: '20px' }}>
              <p className="text-[12px] font-semibold mb-3" style={{ color: '#8B8D98' }}>Thao tác</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {nextSteps.map(ns => (
                  <button key={ns.to} onClick={() => updateStatus(ns.to)}
                    className="w-full h-9 rounded-lg text-[13px] font-medium"
                    style={ns.primary ? { background: '#5B5BD6', color: '#FFF' } : { background: '#FFF', color: '#60646C', border: '1px solid #E8E8EC' }}>
                    {ns.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {(currentStatus === 'in_review' || currentStatus === 'needs_legal_review') && (
            <div className="bg-white rounded-2xl" style={{ border: '1px solid #E8E8EC', padding: '20px' }}>
              <p className="text-[12px] font-semibold mb-3" style={{ color: '#8B8D98' }}>Ghi chú review</p>
              <textarea value={reviewNote} onChange={e => setReviewNote(e.target.value)} rows={3}
                placeholder="Ghi chú cho Legal team..."
                className="w-full px-3 py-2.5 text-[13px] bg-white placeholder:text-[#B9BBC6] resize-none rounded-lg"
                style={{ border: '1px solid #D9D9E0', color: '#1C2024' }} />
            </div>
          )}

          <div className="bg-white rounded-2xl" style={{ border: '1px solid #E8E8EC', padding: '20px' }}>
            <p className="text-[12px] font-semibold mb-3" style={{ color: '#8B8D98' }}>Xuất tài liệu</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button onClick={handleExportText} className="w-full h-9 rounded-lg text-[13px] font-medium" style={{ background: '#FFF', color: '#1C2024', border: '1px solid #E8E8EC' }}>
                Tải Plain Text (.txt)
              </button>
              <button className="w-full h-9 rounded-lg text-[13px] font-medium" style={{ background: '#FFF', color: '#8B8D98', border: '1px solid #E8E8EC' }} title="Sắp ra mắt">
                Tải PDF (sắp ra mắt)
              </button>
              <button className="w-full h-9 rounded-lg text-[13px] font-medium" style={{ background: '#FFF', color: '#8B8D98', border: '1px solid #E8E8EC' }} title="Sắp ra mắt">
                Tải Word (sắp ra mắt)
              </button>
            </div>
          </div>

          <button onClick={() => navigate('/legal')} className="w-full h-9 rounded-lg text-[13px] font-medium" style={{ color: '#60646C', border: '1px solid #E8E8EC' }}>
            Quay về Dashboard
          </button>
        </div>
      </div>
    </div>
  )
}
